import { ProviderContext, Stream, TextTracks } from "../types";
import {
  DEFAULT_BASE,
  MediaType,
  getBoolSetting,
  getPlayerBase,
  parseStreamLink,
} from "./shared";

// Vumeto stream resolution (reverse-engineered from the player at
// player.vumeto.live; verified live 2026-12-21).
//
// The player is a custom HLS player. Each embed page carries a
// per-title session token in a meta tag:
//   GET https://player.vumeto.live/embed/{movie/{id}|tv/{id}/{s}/{e}}
//     -> HTML with <meta name="vumeto-session" content="{token}">
//        and data-providers="..." listing configured providers
//   GET /_player/resolve?type=..&id=..&season=..&episode=..&provider=..
//       (header X-Vumeto-Session: {token})
//     -> { sources: [{provider, quality, type, url, directUrl?,
//                     language, subtitles: [{lang,label,url}]}],
//          providers: [{id, name, status, sourceCount, audioOptions?}] }
// The token is scoped to the embed path it was minted for (cross-title
// resolves 403), so stream.ts mints a fresh token per call. Tokens
// also rotate in the meta tag across page loads, so never cache one
// across calls.
//
// Providers configured on the player host ( /_player/health ):
//
//   Direct playable (PUBLIC absolute URLs — no session needed):
//     Astra (stream-library) — media.vumeto.live MM3U8 generator
//       links ({id} {Title} Season NN hash). Playlists 200 with no
//       headers. Quality is usually "auto"/"1600p" (whole-library).
//     Kumo (uwu) — directUrl is a signed kwsvon HLS playlist that
//       plays with plain GET (200). Its relay `/media/{id}/index.m3u8`
//       403s "Media is available inside the player" — always use
//       directUrl when present. Subtitles are relay-locked (403) and
//       skipped; audio variants via `&audio={optionKey}`.
//     Vega (vidy-miami) — relay-only `/media/{id}/index.m3u8` (403
//       outside the player). No directUrl. Unusable outside the
//       embed; still probed and reported via its relay for players
//       that can play it, gated behind enableVega setting.
//
//   Relay-locked (403 outside the player, no working directUrl):
//     Orion (moviebox-0930) "mp4" sources are player-relay mp4s;
//       directUrls 428/429 outside the player. Subtitles relay-locked.
//     Zen · Anime (aniembed) returns aniembed.se embed pages (webview
//       only — no direct media). Surfaced as type "embed" streams so
//       the webview player can open them; off by default
//       (enableAnimeEmbeds).
//     Flux (streamm4u) — 503 no_sources on probed titles.
//     Vault (cinelite-vault) / Nova (play4u) / Atlas (hdmoviepoint)
//       — not configured on the host.
//
// Anime titles (kind=anime) resolve on the player too: stream-library
// 503s for series, aniembed returns the sub/dub embeds. meta/episodes
// mark anime links so getStream can prefer aniembed when enabled.
//
// Links handled here are opaque strings built by meta/episodes:
//   vumeto:movie:{tmdbId}
//   vumeto:tv:{tmdbId}:{season}:{episode}
//   vumeto:anime-movie:{tmdbId}
//   vumeto:anime-tv:{tmdbId}:{season}:{episode}

interface PlayerSource {
  url?: string;
  directUrl?: string;
  type?: string;
  quality?: string;
  language?: string;
  provider?: string;
  subtitles?: { lang?: string; label?: string; url?: string }[];
  audioOptionKey?: string;
}

interface PlayerProviderMeta {
  id?: string;
  name?: string;
  status?: string;
  sourceCount?: number;
  audioOptions?: { key?: string; label?: string; language?: string; default?: boolean }[];
}

interface ResolveResponse {
  sources?: PlayerSource[];
  providers?: PlayerProviderMeta[];
  pendingProviders?: string[];
  playerSession?: string;
  error?: string;
}

interface PlayerProvider {
  slug: string;
  name: string;
  /** Use directUrl when present (Kumo). */
  preferDirect?: boolean;
  /** Relay URLs are locked to the player iframe — skip unless enabled. */
  relayLocked?: boolean;
}

const PROVIDERS: PlayerProvider[] = [
  { slug: "stream-library", name: "Astra" },
  { slug: "uwu", name: "Kumo", preferDirect: true },
  { slug: "vidy-miami", name: "Vega", relayLocked: true },
  { slug: "moviebox-0930", name: "Orion", relayLocked: true },
  { slug: "streamm4u", name: "Flux", relayLocked: true },
  { slug: "aniembed", name: "Zen · Anime", relayLocked: true },
];

function embedPath(isTv: boolean, id: string, season?: number, episode?: number): string {
  return isTv ? `/embed/tv/${id}/${season}/${episode}` : `/embed/movie/${id}`;
}

async function mintSession(
  providerContext: ProviderContext,
  playerBase: string,
  signal: AbortSignal | undefined,
  path: string,
): Promise<string> {
  const { data } = await providerContext.axios.get<string>(
    `${playerBase}${path}`,
    {
      headers: {
        ...providerContext.commonHeaders,
        Accept: "text/html",
      },
      signal,
      timeout: 30000,
      responseType: "text",
    },
  );
  const html = String(data ?? "");
  const m = html.match(
    /<meta\s+name="vumeto-session"\s+content="([^"]+)"/,
  );
  if (!m) {
    throw new Error("Vumeto: player session token not found in embed page");
  }
  return m[1];
}

async function resolveProvider(
  providerContext: ProviderContext,
  playerBase: string,
  signal: AbortSignal | undefined,
  token: string,
  params: Record<string, string | number>,
  provider: string,
  audioKey?: string,
): Promise<ResolveResponse> {
  const query = new URLSearchParams({
    ...params,
    provider,
    ...(audioKey ? { audio: audioKey } : {}),
  } as Record<string, string>);
  const { data } = await providerContext.axios.get<ResolveResponse>(
    `${playerBase}/_player/resolve?${query.toString()}`,
    {
      headers: {
        "X-Vumeto-Session": token,
        Accept: "application/json",
        Referer: `${playerBase}/`,
      },
      signal,
      timeout: 40000,
    },
  );
  return data;
}

function mediaTypeOf(url: string, declared?: string): string {
  const path = url.split("?")[0].split("#")[0].toLowerCase();
  if (path.endsWith(".m3u8")) return "hls";
  if (path.endsWith(".mpd")) return "dash";
  if (path.endsWith(".mp4") || path.endsWith(".mkv") || path.endsWith(".webm")) return "http";
  if (declared === "application/x-mpegurl") return "hls";
  if (declared === "video/mp4") return "http";
  return "http";
}

function looksLikeMedia(url: string): boolean {
  const path = url.split("?")[0].split("#")[0].toLowerCase();
  return (
    path.endsWith(".m3u8") ||
    path.endsWith(".mpd") ||
    path.endsWith(".mp4") ||
    path.endsWith(".mkv") ||
    path.endsWith(".webm")
  );
}

function normalizeQuality(raw: string | undefined): string | undefined {
  if (!raw) return undefined;
  const m = raw.trim().match(/^(\d{3,4})p?$/i);
  return m ? m[1] : undefined;
}

function isRelayUrl(url: string, playerBase: string): boolean {
  return url.startsWith("/media/") || url.startsWith(`${playerBase}/media/`);
}

function toSubtitles(
  list: PlayerSource["subtitles"],
  playerBase: string,
): TextTracks {
  if (!Array.isArray(list)) return [];
  const tracks: TextTracks = [];
  const seen = new Set<string>();
  for (const sub of list) {
    const rawUrl = typeof sub?.url === "string" ? sub.url : "";
    if (!rawUrl || seen.has(rawUrl)) continue;
    // Relay-locked subtitles 403 outside the player — skip them.
    if (isRelayUrl(rawUrl, playerBase)) continue;
    const url = rawUrl;
    const path = url.split("?")[0].split("#")[0].toLowerCase();
    let type: TextTracks[number]["type"] | null = null;
    if (path.endsWith(".vtt")) type = "text/vtt";
    else if (path.endsWith(".srt")) type = "application/x-subrip";
    else if (path.endsWith(".xml") || path.endsWith(".ttml")) type = "application/ttml+xml";
    else continue;
    seen.add(url);
    const label = (sub.label || sub.lang || "Unknown").trim();
    tracks.push({ title: label, language: label, type, uri: url });
    if (tracks.length >= 40) break;
  }
  return tracks;
}

export const getStream = async function ({
  link,
  type,
  signal,
  providerContext,
  isDownload,
}: {
  link: string;
  type: string;
  signal?: AbortSignal;
  providerContext: ProviderContext;
  isDownload?: boolean;
}): Promise<Stream[]> {
  const parsed = parseStreamLink(link);
  if (!parsed) {
    throw new Error(`Vumeto: unrecognized media link "${link}"`);
  }
  const isTv = typeof parsed.season === "number";
  const mediaType: MediaType = isTv ? "tv" : "movie";
  const id = parsed.id;

  const playerBase = await getPlayerBase(providerContext);
  const siteBase = DEFAULT_BASE;
  const includeSubtitles = await getBoolSetting(
    providerContext,
    "includeSubtitles",
    true,
  );
  const enableRelayServers = await getBoolSetting(
    providerContext,
    "enableRelayServers",
    false,
  );
  const enableAnimeEmbeds = await getBoolSetting(
    providerContext,
    "enableAnimeEmbeds",
    false,
  );
  const enableHindiAudio = await getBoolSetting(
    providerContext,
    "enableHindiAudio",
    false,
  );

  const ePath = embedPath(isTv, id, parsed.season, parsed.episode);
  let token: string;
  try {
    token = await mintSession(providerContext, playerBase, signal, ePath);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    throw new Error(`Vumeto: could not start player session (${msg.slice(0, 160)})`);
  }

  const baseParams: Record<string, string | number> = isTv
    ? {
        type: "tv",
        id,
        season: parsed.season as number,
        episode: parsed.episode as number,
      }
    : { type: "movie", id };

  const playbackHeaders = {
    Referer: `${playerBase}${ePath}`,
    "User-Agent":
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  };

  const streams: Stream[] = [];
  const errors: string[] = [];

  const probeProvider = async (prov: PlayerProvider): Promise<void> => {
    let res: ResolveResponse;
    try {
      res = await resolveProvider(
        providerContext,
        playerBase,
        signal,
        token,
        baseParams,
        prov.slug,
      );
    } catch (err) {
      const status =
        (err as { response?: { status?: number } })?.response?.status ??
        (err as { status?: number })?.status;
      const msg = err instanceof Error ? err.message : String(err);
      errors.push(
        `${prov.name}: ${status ? `HTTP ${status} ` : ""}${msg.slice(0, 120)}`,
      );
      return;
    }

    const meta = (res.providers || []).find((p) => p.id === prov.slug);
    const sources = Array.isArray(res.sources) ? res.sources : [];
    if (sources.length === 0) {
      errors.push(
        `${prov.name}: ${meta?.status ?? "no sources"}`,
      );
      return;
    }

    const wantRelay =
      enableRelayServers || (prov.slug === "aniembed" && enableAnimeEmbeds);

    for (const src of sources) {
      const isEmbed =
        typeof src.url === "string" &&
        (/aniembed\.se\/e\//.test(src.url) || src.quality === "Sub embed" || src.quality === "Dub embed");
      let url = prov.preferDirect && src.directUrl ? src.directUrl : src.url || "";
      if (!url) continue;

      const relay = isRelayUrl(url, playerBase);
      if (relay && !wantRelay) {
        // Locked to the player iframe — not playable via the app player.
        continue;
      }
      if (isEmbed) {
        if (!enableAnimeEmbeds) continue;
        const label = src.quality === "Dub embed" ? "Dub" : "Sub";
        streams.push({
          server: `${prov.name} (${label})`,
          link: url,
          type: "embed",
          headers: playbackHeaders,
        });
        continue;
      }
      if (!looksLikeMedia(url)) continue;

      const streamType = mediaTypeOf(url, src.type);
      if (isDownload && (streamType === "dash" || streamType === "embed")) continue;

      const quality = normalizeQuality(src.quality);
      const subs = includeSubtitles
        ? toSubtitles(src.subtitles, playerBase)
        : [];
      const langSuffix =
        src.language && src.language !== "Original" && src.language !== "English"
          ? ` (${src.language})`
          : "";

      streams.push({
        server: `${prov.name}${langSuffix}`,
        link: url,
        type: streamType,
        ...(quality ? { quality } : {}),
        ...(subs.length ? { subtitles: subs } : {}),
        headers: playbackHeaders,
      });
    }

    // Kumo Hindi audio variant (opt-in): resolve the Hindi audio
    // option and append its directUrl source.
    if (prov.slug === "uwu" && enableHindiAudio) {
      const opts = meta?.audioOptions || [];
      const hindi = opts.find(
        (o) => o.language === "hi" || /hindi/i.test(o.label || ""),
      );
      if (hindi?.key) {
        try {
          const res2 = await resolveProvider(
            providerContext,
            playerBase,
            signal,
            token,
            baseParams,
            prov.slug,
            hindi.key,
          );
          for (const src2 of res2.sources || []) {
            const url2 = src2.directUrl || src2.url || "";
            if (!url2 || isRelayUrl(url2, playerBase)) continue;
            if (!looksLikeMedia(url2)) continue;
            streams.push({
              server: `${prov.name} (Hindi)`,
              link: url2,
              type: mediaTypeOf(url2, src2.type),
              ...(normalizeQuality(src2.quality)
                ? { quality: normalizeQuality(src2.quality) }
                : {}),
              ...(includeSubtitles && toSubtitles(src2.subtitles, playerBase).length
                ? { subtitles: toSubtitles(src2.subtitles, playerBase) }
                : {}),
              headers: playbackHeaders,
            });
          }
        } catch {
          // Hindi variant is best-effort; English Kumo already added.
        }
      }
    }
  };

  for (const prov of PROVIDERS) {
    await probeProvider(prov);
  }

  if (streams.length === 0) {
    const where = isTv
      ? `series ${id} S${parsed.season}E${parsed.episode}`
      : `movie ${id}`;
    throw new Error(
      `Vumeto: no streaming source found for ${where} (${errors.join("; ")})`,
    );
  }
  return streams;
};
