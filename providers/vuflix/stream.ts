import { ProviderContext, Stream, TextTracks } from "../types";
import {
  getBoolSetting,
  getPlayerBase,
  getSiteBase,
  parseStreamLink,
} from "./shared";

// Vuflix stream resolution (verified live 2026-12-21):
//
// Primary — the site's own player API, mirroring player.js:
//   GET {site}/api/player/session            (sets vf_ps cookie)
//   GET {site}/api/player/sources?type={movie|tv}&tmdbId={id}
//       [&season=&episode=]&provider=vidfast
//       -> { sources: [...] }   (vidfast is the site's only
//       autoLoad provider; other providers are manual-only)
// From the sandbox IP this endpoint returns an empty stub
// ({ok:true,sources:[],player:"toflix-embed"}) for every
// provider/title — the site's ProxyGuard appears to gate
// scrapes by client fingerprint/IP. The flow below follows
// the site's player protocol exactly; on residential
// clients the scrape is expected to answer.
//
// Fallback — the farm's cinepro backend (same operator as
// Chillflix), verified live from the sandbox:
//   GET https://www.chillflix.pw/api/cinepro/sources
//       ?type={movie|tv}&tmdbId={id}[&season=&episode=]
//   -> { sources: [{ url (signed proxy HLS), type,
//        quality, provider: {id,name}, audioTracks }],
//        subtitles: [...] }
// Cold titles scrape asynchronously server-side; the call
// is retried twice with a short pause when no sources are
// returned yet.
//
// Links handled here are opaque strings built by meta/episodes:
//   vuflix:movie:{tmdbId}
//   vuflix:tv:{tmdbId}:{season}:{episode}

interface CineproAudioTrack {
  id?: string;
  language?: string;
  label?: string;
}

interface CineproSource {
  url?: string;
  type?: string;
  quality?: string;
  provider?: { id?: string; name?: string };
  audioTracks?: CineproAudioTrack[];
}

interface CineproSubtitle {
  url?: string;
  file?: string;
  path?: string;
  language?: string;
  label?: string;
  title?: string;
}

interface CineproResponse {
  sources?: CineproSource[];
  subtitles?: CineproSubtitle[];
}

interface OwnQuality {
  url?: string;
  quality?: string;
  label?: string;
  type?: string;
}

interface OwnAudioTrack {
  language?: string;
  label?: string;
  name?: string;
}

interface OwnCandidate {
  url?: string;
}

interface OwnSource {
  provider?: string;
  providerName?: string;
  publicLabel?: string;
  name?: string;
  url?: string;
  type?: string;
  format?: string;
  quality?: string;
  language?: string;
  qualities?: OwnQuality[];
  candidates?: (string | OwnCandidate)[];
  audioTracks?: OwnAudioTrack[];
  subtitles?: CineproSubtitle[];
}

interface OwnSourcesResponse {
  ok?: boolean;
  sources?: OwnSource[];
  error?: string;
}

const LANG_NAMES: Record<string, string> = {
  eng: "English", en: "English", english: "English",
  hin: "Hindi", hi: "Hindi", hindi: "Hindi",
  ara: "Arabic", ar: "Arabic", arabic: "Arabic",
  spa: "Spanish", es: "Spanish", spanish: "Spanish",
  fra: "French", fre: "French", fr: "French", french: "French",
  ger: "German", deu: "German", de: "German", german: "German",
  ita: "Italian", it: "Italian", italian: "Italian",
  por: "Portuguese", pt: "Portuguese", portuguese: "Portuguese",
  rus: "Russian", ru: "Russian", russian: "Russian",
  jpn: "Japanese", ja: "Japanese", japanese: "Japanese",
  kor: "Korean", ko: "Korean", korean: "Korean",
  zho: "Chinese", chi: "Chinese", zh: "Chinese", chinese: "Chinese",
  tur: "Turkish", tr: "Turkish", turkish: "Turkish",
  nld: "Dutch", nl: "Dutch", dutch: "Dutch",
  pol: "Polish", pl: "Polish", polish: "Polish",
  urd: "Urdu", ur: "Urdu", urdu: "Urdu",
  ben: "Bengali", bn: "Bengali", bengali: "Bengali",
  tam: "Tamil", ta: "Tamil", tamil: "Tamil",
  tel: "Telugu", te: "Telugu", telugu: "Telugu",
  kan: "Kannada", kn: "Kannada", kannada: "Kannada",
  mal: "Malayalam", ml: "Malayalam", malayalam: "Malayalam",
  ind: "Indonesian", id: "Indonesian", indonesian: "Indonesian",
  und: "Unknown",
};

function normalizeLang(raw?: string): string {
  if (!raw) return "Unknown";
  const key = raw.trim().toLowerCase();
  if (!key) return "Unknown";
  if (LANG_NAMES[key]) return LANG_NAMES[key];
  const stripped = key.replace(/[\d_\-]+$/g, "").replace(/[-_].*$/, "");
  if (LANG_NAMES[stripped]) return LANG_NAMES[stripped];
  const cleaned = raw.trim().replace(/\d+$/, "");
  return cleaned
    ? cleaned.charAt(0).toUpperCase() + cleaned.slice(1)
    : "Unknown";
}

function qualityTag(quality?: string): string | undefined {
  const m = (quality ?? "").match(/(\d{3,4})/);
  if (!m) return undefined;
  const n = parseInt(m[1], 10);
  if (n >= 2160) return "2160";
  if (n >= 1080) return "1080";
  if (n >= 720) return "720";
  if (n >= 480) return "480";
  return "360";
}

function absoluteUrl(base: string, value: string): string {
  if (/^https?:\/\//i.test(value)) return value;
  return value.startsWith("/") ? `${base}${value}` : `${base}/${value}`;
}

function mapSubtitles(
  base: string,
  subs?: CineproSubtitle[],
): TextTracks | undefined {
  if (!Array.isArray(subs) || subs.length === 0) return undefined;
  const tracks: TextTracks = [];
  const seen = new Set<string>();
  for (const s of subs) {
    const raw = s?.url || s?.file || s?.path || "";
    if (!raw || typeof raw !== "string") continue;
    const uri = absoluteUrl(base, raw);
    const language = normalizeLang(s?.language || s?.label || s?.title);
    const dedupe = `${language}|${uri}`;
    if (seen.has(dedupe)) continue;
    seen.add(dedupe);
    tracks.push({
      title: (s?.label || s?.title || language).trim(),
      language,
      type: /\.srt(?:[?#]|$)/i.test(uri)
        ? "application/x-subrip"
        : "text/vtt",
      uri,
    });
  }
  return tracks.length ? tracks : undefined;
}

function audioTags(tracks?: OwnAudioTrack[] | CineproAudioTrack[]): string[] {
  if (!Array.isArray(tracks)) return [];
  return tracks
    .map((a) => normalizeLang(a?.language || a?.label))
    .filter((v, i, arr) => v && v !== "Unknown" && arr.indexOf(v) === i)
    .map((l) => `${l} audio`);
}

// Embed-page urls (iframe players) are not playable media
// files; the site's player renders them in an <iframe>.
// Mirror its isIframeSource checks and skip those entries.
function isEmbedEntry(url: string, type?: string): boolean {
  const t = (type ?? "").toLowerCase();
  if (t === "iframe" || t === "embed") return true;
  if (/\.m3u8(?:[?#]|$)/i.test(url) || /\.mp4(?:[?#]|$)/i.test(url)) {
    return false;
  }
  if (/vidfast\.vc\/(?:movie|tv)\//i.test(url)) return true;
  if (/vidking\.net\/embed\//i.test(url)) return true;
  if (/cineplay\.to\/(?:movie|tv)\//i.test(url) && /[?&]play=true\b/i.test(url)) {
    return true;
  }
  if (/\/embed\//i.test(url)) return true;
  return false;
}

function extractSessionCookie(headers: unknown): string {
  const raw =
    headers && typeof headers === "object"
      ? (headers as Record<string, unknown>)["set-cookie"]
      : undefined;
  const list = Array.isArray(raw) ? raw : typeof raw === "string" ? [raw] : [];
  const parts: string[] = [];
  for (const item of list) {
    if (typeof item !== "string") continue;
    const m = item.match(/(vf_ps=[^;]+)/);
    if (m) parts.push(m[1]);
  }
  return parts.join("; ");
}

async function fetchOwnStreams(
  providerContext: ProviderContext,
  signal: AbortSignal | undefined,
  siteBase: string,
  kind: "movie" | "tv",
  tmdbId: string,
  includeSubtitles: boolean,
  season?: number,
  episode?: number,
): Promise<Stream[]> {
  // Player session cookie (vf_ps) — required by ProxyGuard
  // before /sources, mirroring fetchSources() in player.js.
  let cookie = "";
  try {
    const ses = await providerContext.axios.get(
      `${siteBase}/api/player/session`,
      {
        headers: {
          ...providerContext.commonHeaders,
          Referer: `${siteBase}/`,
          Accept: "application/json",
        },
        signal,
        timeout: 20000,
      },
    );
    cookie = extractSessionCookie(ses?.headers);
  } catch {
    // Session seeding is best-effort; continue without it.
  }

  const params: Record<string, string> = {
    type: kind,
    tmdbId,
    provider: "vidfast",
  };
  if (kind === "tv") {
    params.season = String(season ?? 1);
    params.episode = String(episode ?? 1);
  }
  const query = new URLSearchParams(params).toString();
  const { data } = await providerContext.axios.get<OwnSourcesResponse>(
    `${siteBase}/api/player/sources?${query}`,
    {
      headers: {
        ...providerContext.commonHeaders,
        Referer: `${siteBase}/`,
        Accept: "application/json",
        ...(cookie ? { Cookie: cookie } : {}),
      },
      signal,
      timeout: 55000,
    },
  );

  const sources = Array.isArray(data?.sources) ? data.sources : [];
  const streams: Stream[] = [];
  const seen = new Set<string>();
  for (const src of sources) {
    const serverName =
      (typeof src?.providerName === "string" && src.providerName) ||
      (typeof src?.publicLabel === "string" && src.publicLabel) ||
      (typeof src?.name === "string" && src.name) ||
      (typeof src?.provider === "string" && src.provider) ||
      "Vuflix";
    const subtitles = includeSubtitles
      ? mapSubtitles(siteBase, src?.subtitles)
      : undefined;
    const tags = [
      ...audioTags(src?.audioTracks),
    ];

    const entries: { url: string; quality?: string; type?: string }[] = [];
    if (Array.isArray(src?.qualities) && src.qualities.length > 0) {
      for (const q of src.qualities) {
        if (q?.url) {
          entries.push({
            url: q.url,
            quality: q.quality || q.label,
            type: q.type || src.type,
          });
        }
      }
    } else if (Array.isArray(src?.candidates) && src.candidates.length > 0) {
      const first = src.candidates[0];
      const u = typeof first === "string" ? first : first?.url;
      if (u) entries.push({ url: u, quality: src.quality, type: src.type });
    } else if (src?.url) {
      entries.push({ url: src.url, quality: src.quality, type: src.type || src.format });
    }

    for (const entry of entries) {
      const url = entry.url;
      if (!url || !/^https:\/\//i.test(url)) continue;
      if (isEmbedEntry(url, entry.type)) continue;
      const stype =
        entry.type === "mp4" || /\.mp4(?:[?#]|$)/i.test(url) ? "mp4" : "hls";
      const q = qualityTag(entry.quality);
      const dedupe = `${serverName}|${q || ""}|${stype}|${url}`;
      if (seen.has(dedupe)) continue;
      seen.add(dedupe);
      streams.push({
        server: serverName,
        link: url,
        type: stype,
        ...(q ? { quality: q } : {}),
        tags: [
          ...(entry.quality ? [entry.quality] : []),
          ...tags,
        ],
        ...(subtitles ? { subtitles } : {}),
      });
      if (streams.length >= 6) return streams;
    }
  }
  return streams;
}

async function fetchCineproSources(
  providerContext: ProviderContext,
  signal: AbortSignal | undefined,
  playerBase: string,
  siteBase: string,
  kind: "movie" | "tv",
  tmdbId: string,
  season?: number,
  episode?: number,
): Promise<CineproResponse> {
  const params: Record<string, string> = {
    type: kind,
    tmdbId,
  };
  if (kind === "tv") {
    params.season = String(season ?? 1);
    params.episode = String(episode ?? 1);
  }
  const query = new URLSearchParams(params).toString();
  const url = `${playerBase}/api/cinepro/sources?${query}`;
  const { data } = await providerContext.axios.get<CineproResponse>(url, {
    headers: {
      ...providerContext.commonHeaders,
      Referer: `${siteBase}/`,
      Accept: "application/json",
    },
    signal,
    timeout: 45000,
  });
  return data;
}

function mapCineproStreams(
  sources: CineproSource[],
  playerBase: string,
  subtitles: TextTracks | undefined,
): Stream[] {
  const streams: Stream[] = [];
  const seen = new Set<string>();
  for (const src of sources) {
    const url = src?.url;
    if (!url || !/^https:\/\//i.test(url)) continue;
    const serverName =
      (typeof src?.provider?.name === "string" && src.provider.name) ||
      (typeof src?.provider?.id === "string" && src.provider.id) ||
      "CinePro";
    const q = qualityTag(src?.quality);
    const stype =
      src?.type === "mp4" || src?.type === "webm" ? src.type : "hls";
    const dedupe = `${serverName}|${q || ""}|${stype}`;
    if (seen.has(dedupe)) continue;
    seen.add(dedupe);
    streams.push({
      server: serverName,
      link: url,
      type: stype,
      ...(q ? { quality: q } : {}),
      tags: [
        ...(src?.quality ? [src.quality] : []),
        ...audioTags(src?.audioTracks),
      ],
      ...(subtitles ? { subtitles } : {}),
    });
    if (streams.length >= 6) break;
  }
  void playerBase;
  return streams;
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
  void type;
  void isDownload;
  const parsed = parseStreamLink(link);
  if (!parsed) {
    throw new Error(`Vuflix: unrecognized stream link "${link}"`);
  }
  const isTv =
    typeof parsed.season === "number" && typeof parsed.episode === "number";
  const kind: "movie" | "tv" = isTv ? "tv" : "movie";

  const siteBase = await getSiteBase(providerContext);
  const playerBase = await getPlayerBase(providerContext);
  const includeSubtitles = await getBoolSetting(
    providerContext,
    "includeSubtitles",
    true,
  );

  const targetLabel = isTv
    ? `series ${parsed.id} S${parsed.season}E${parsed.episode}`
    : `movie ${parsed.id}`;

  // Primary: site's own vidfast source via its player API.
  let ownError: string | null = null;
  try {
    const own = await fetchOwnStreams(
      providerContext,
      signal,
      siteBase,
      kind,
      parsed.id,
      includeSubtitles,
      parsed.season,
      parsed.episode,
    );
    if (own.length > 0) return own;
    ownError = "own player returned no playable sources";
  } catch (e) {
    ownError = (e as Error)?.message ?? "unknown error";
  }

  // Fallback: farm cinepro backend (cold titles warm
  // asynchronously; retry twice with a short pause).
  let cineproError: string | null = null;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const data = await fetchCineproSources(
        providerContext,
        signal,
        playerBase,
        siteBase,
        kind,
        parsed.id,
        parsed.season,
        parsed.episode,
      );
      const subtitles = includeSubtitles
        ? mapSubtitles(playerBase, data?.subtitles)
        : undefined;
      const streams = mapCineproStreams(
        Array.isArray(data?.sources) ? data.sources : [],
        playerBase,
        subtitles,
      );
      if (streams.length > 0) return streams;
      cineproError = "no sources returned yet";
    } catch (e) {
      cineproError = (e as Error)?.message ?? "unknown error";
    }
    if (attempt < 2) {
      await new Promise((r) => setTimeout(r, 2500));
    }
  }

  throw new Error(
    `Vuflix: no streaming source found for ${targetLabel}` +
      ` (own: ${ownError ?? "none"}; cinepro: ${cineproError ?? "none"})`,
  );
};
