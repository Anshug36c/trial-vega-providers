import { ProviderContext, Stream, TextTracks } from "../types";
import { parseStreamLink } from "./shared";

// FlikHub stream resolution.
//
// FlikHub's "Direct" player is player.cinezo.live/embed/{movie|tv}/...
// That embed app (a customized Yenime/PStream-style player) resolves the
// TMDB id against six internal server backends. The URL templates below
// were extracted from the embed bundle (assets/index-*.js, function nr)
// and verified live on 2026-12-21:
//
//   jennifer -> https://punkflix.net/{movie/{id}|tv/{id}/{s}/{e}}.json
//               JSON: stream.hls (media.punkflix.net, needs
//               Referer: https://player.cinezo.live/embed/...),
//               quality.resolution, audio[], subtitles[] (VTT).
//               Verified: movie + TV HLS serve (122 KB master playlist).
//   zendaya  -> https://proxy.yenime.net/{movie|tv}?id=&mode=json&sources=zendaya&hevc=1
//               JSON: source.url = signed DASH manifest on the same host.
//               Verified: manifest serves (MPD XML) with the Cinezo
//               referer. Vega has no DASH type, so this is returned with
//               type "dash" — players that support DASH can use it.
//   anne     -> https://q.vidgold.vip/pk/{movie/{id}|tv/{id}/{s}/{e}}/index.m3u8
//               Direct HLS. Currently 404s ("not on bloodstone") for
//               tested titles — gated behind the enableAnne setting.
//   berlin   -> https://proxy1.flikhub.net/{movie|tv}?id=&mode=json&sources=berlin&hevc=1
//               JSON: source.qualities[] are proxy-wrapped HLS URLs that
//               REQUIRE Referer: https://player.cinezo.live/embed/...
//               Currently 502s upstream on every quality (verified) —
//               gated behind enableFlikhub.
//   sadie    -> same FlikHub proxy, sources=sadie. "Sadie (Hindi)" dubbed
//               HLS variants (1080P/720P/480P) + a 96-118 track VTT
//               subtitle set (cache.vdrk.site). Video verified serving
//               with the Cinezo referer. Gated behind enableFlikhub.
//   scarlet  -> proxy.yenime.net sources=scarlet — 404s (verified),
//               deliberately not probed.
//
// Order: Jennifer first (best quality metadata + subtitles), then
// Zendaya, then the optional servers. When isDownload is true the HLS
// servers are still returned (there is no direct-file alternative);
// DASH is dropped for downloads since downloaders cannot use it.
//
// Links handled here are opaque strings built by meta.ts/episodes.ts:
//   flikhub:movie:{tmdbId}
//   flikhub:tv:{tmdbId}:{season}:{episode}

const CINEZO_REFERER_MOVIE = "https://player.cinezo.live/embed/movie/";
const CINEZO_REFERER_TV = "https://player.cinezo.live/embed/tv/";

interface JenniferResponse {
  title?: string;
  quality?: { resolution?: string };
  stream?: { hls?: string; original?: string; remux?: string | null };
  audio?: { language?: string; title?: string; default?: boolean }[];
  subtitles?: { language?: string; title?: string; url?: string }[];
}

interface YenimeResponse {
  source?: { source?: string; label?: string; url?: string; type?: string };
}

interface FlikhubQuality {
  quality?: string;
  codec?: string;
  url?: string;
}

interface FlikhubResponse {
  subtitles?: { label?: string; file?: string; type?: string }[];
  source?: {
    source?: string;
    label?: string;
    url?: string;
    type?: string;
    qualities?: FlikhubQuality[];
  };
}

function isTvTarget(t: { season?: number; episode?: number }): boolean {
  return typeof t.season === "number" && typeof t.episode === "number";
}

function cinezoReferer(t: { id: string; season?: number; episode?: number }): string {
  return isTvTarget(t)
    ? `${CINEZO_REFERER_TV}${t.id}/${t.season}/${t.episode}`
    : `${CINEZO_REFERER_MOVIE}${t.id}`;
}

function resolutionToTag(resolution?: string): string | undefined {
  const m = (resolution ?? "").match(/(\d{3,4})\s*x\s*(\d{3,4})/);
  if (!m) return undefined;
  const h = parseInt(m[2], 10);
  if (h >= 2160) return "2160";
  if (h >= 1080) return "1080";
  if (h >= 720) return "720";
  if (h >= 480) return "480";
  return "360";
}

function qualityLabel(q?: string): string | undefined {
  const m = (q ?? "").match(/(\d{3,4})\s*P/i);
  return m ? m[1] : undefined;
}

// Map BCP-47-ish / ISO-639 codes and display labels to subtitle language
// metadata Vega understands. Returns the display language name.
const LANG_NAMES: Record<string, string> = {
  eng: "English", en: "English", english: "English",
  hin: "Hindi", hi: "Hindi", hindi: "Hindi",
  ara: "Arabic", ar: "Arabic", arabic: "Arabic",
  spa: "Spanish", es: "Spanish", spanish: "Spanish",
  fra: "French", fr: "French", french: "French",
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
  ind: "Indonesian", id: "Indonesian", indonesian: "Indonesian",
};

function normalizeLang(raw?: string): string {
  if (!raw) return "Unknown";
  const key = raw.trim().toLowerCase();
  if (!key) return "Unknown";
  if (LANG_NAMES[key]) return LANG_NAMES[key];
  // e.g. "Arabic2" / "english-forced" -> strip trailing digits/tags
  const stripped = key.replace(/[\d_\-]+$/g, "").replace(/[-_].*$/, "");
  if (LANG_NAMES[stripped]) return LANG_NAMES[stripped];
  return raw.trim().replace(/\d+$/, "") || "Unknown";
}

function titleCase(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

async function getSetting(
  providerContext: ProviderContext,
  key: string,
  fallback: boolean,
): Promise<boolean> {
  try {
    const v = await providerContext.kvStore?.get<boolean>(key);
    if (typeof v === "boolean") return v;
  } catch {
    // no kvStore (CLI) — fall through to the default
  }
  return fallback;
}

// The Cinezo-player backends sit behind Cloudflare bot rules that key on
// the User-Agent in opposite ways (verified live 2026-12-21 — this is
// the single most important quirk of this provider):
//   * PunkFlix (Jennifer) and VidGold (Anne) REQUIRE a browser User-Agent
//     from commonHeaders — an empty/axios UA gets 403.
//   * Yenime (Zendaya) and FlikHub (Berlin/Sadie) REQUIRE an EMPTY
//     User-Agent — a browser UA gets 403 instead (the empty UA is what
//     the Cinezo player's own fetch effectively sends via its proxy).
// So each server fetch explicitly sets its User-Agent rather than
// inheriting commonHeaders wholesale.
function browserHeaders(
  providerContext: ProviderContext,
  referer: string,
): Record<string, string> {
  return {
    ...providerContext.commonHeaders,
    Referer: referer,
  };
}

function emptyUaHeaders(referer: string): Record<string, string> {
  return {
    "User-Agent": "",
    Referer: referer,
    Accept: "application/json",
  };
}

async function probe(
  providerContext: ProviderContext,
  url: string,
  referer: string,
  headers: Record<string, string>,
): Promise<boolean> {
  try {
    const res = await providerContext.axios.get(url, {
      headers: {
        ...headers,
        Range: "bytes=0-1023",
      },
      responseType: "text",
      timeout: 15000,
      maxRedirects: 5,
      validateStatus: () => true,
    });
    const body = typeof res.data === "string" ? res.data : "";
    return res.status === 200 && body.startsWith("#EXTM3U");
  } catch {
    return false;
  }
}

async function fetchJennifer(
  providerContext: ProviderContext,
  t: { id: string; season?: number; episode?: number },
  includeSubtitles: boolean,
): Promise<Stream | null> {
  const url = isTvTarget(t)
    ? `https://punkflix.net/tv/${t.id}/${t.season}/${t.episode}.json`
    : `https://punkflix.net/movie/${t.id}.json`;
  const { data } = await providerContext.axios.get<JenniferResponse>(url, {
    headers: {
      ...browserHeaders(providerContext, cinezoReferer(t)),
      Accept: "application/json",
    },
    timeout: 30000,
  });
  const hlsUrl = data?.stream?.hls || data?.stream?.original;
  if (!hlsUrl || typeof hlsUrl !== "string") return null;

  const tag = resolutionToTag(data?.quality?.resolution);
  const audioLangs = Array.isArray(data?.audio)
    ? data.audio
        .map((a) => normalizeLang(a?.language))
        .filter((v, i, arr) => v && v !== "Unknown" && arr.indexOf(v) === i)
    : [];

  let subtitles: TextTracks | undefined;
  if (includeSubtitles && Array.isArray(data?.subtitles)) {
    const tracks: TextTracks = [];
    const seen = new Set<string>();
    for (const s of data.subtitles) {
      const uri = s?.url;
      if (!uri || typeof uri !== "string") continue;
      const language = normalizeLang(s.language || s.title);
      const dedupe = `${language}|${uri}`;
      if (seen.has(dedupe)) continue;
      seen.add(dedupe);
      tracks.push({
        title: s.title || titleCase(language),
        language,
        type: "text/vtt",
        uri,
      });
    }
    if (tracks.length) subtitles = tracks;
  }

  return {
    server: "Jennifer 4K",
    link: hlsUrl,
    type: "hls",
    ...(tag ? { quality: tag } : {}),
    tags: [
      ...(tag ? [`${tag}p`] : []),
      ...(audioLangs.length ? audioLangs.map((l) => `${l} audio`) : []),
    ],
    ...(subtitles ? { subtitles } : {}),
    // media.punkflix.net strictly requires the browser UA + Cinezo
    // referer at playback time (verified: empty UA -> 403).
    headers: browserHeaders(providerContext, cinezoReferer(t)),
  };
}

async function fetchZendaya(
  providerContext: ProviderContext,
  t: { id: string; season?: number; episode?: number },
): Promise<Stream | null> {
  const url = isTvTarget(t)
    ? `https://proxy.yenime.net/tv?id=${t.id}&season=${t.season}&episode=${t.episode}&mode=json&sources=zendaya&hevc=1`
    : `https://proxy.yenime.net/movie?id=${t.id}&mode=json&sources=zendaya&hevc=1`;
  const { data } = await providerContext.axios.get<YenimeResponse>(url, {
    headers: emptyUaHeaders(cinezoReferer(t)),
    timeout: 30000,
  });
  const manifestUrl = data?.source?.url;
  if (!manifestUrl || typeof manifestUrl !== "string") return null;
  return {
    server: "Zendaya",
    link: manifestUrl,
    type: "dash",
    tags: ["DASH"],
    // proxy.yenime.net 403s the browser UA — playback must send the
    // empty UA + Cinezo referer (verified live).
    headers: emptyUaHeaders(cinezoReferer(t)),
  };
}

async function fetchAnne(
  providerContext: ProviderContext,
  t: { id: string; season?: number; episode?: number },
): Promise<Stream | null> {
  const url = isTvTarget(t)
    ? `https://q.vidgold.vip/pk/tv/${t.id}/${t.season}/${t.episode}/index.m3u8`
    : `https://q.vidgold.vip/pk/movie/${t.id}/index.m3u8`;
  if (
    !(await probe(
      providerContext,
      url,
      cinezoReferer(t),
      browserHeaders(providerContext, cinezoReferer(t)),
    ))
  )
    return null;
  return {
    server: "Anne",
    link: url,
    type: "hls",
    tags: ["Anne"],
    headers: browserHeaders(providerContext, cinezoReferer(t)),
  };
}

async function fetchFlikhubServer(
  providerContext: ProviderContext,
  t: { id: string; season?: number; episode?: number },
  sourceId: "berlin" | "sadie",
  includeSubtitles: boolean,
): Promise<Stream[]> {
  const url = isTvTarget(t)
    ? `https://proxy1.flikhub.net/tv?id=${t.id}&season=${t.season}&episode=${t.episode}&mode=json&sources=${sourceId}&hevc=1`
    : `https://proxy1.flikhub.net/movie?id=${t.id}&mode=json&sources=${sourceId}&hevc=1`;
  const { data } = await providerContext.axios.get<FlikhubResponse>(url, {
    headers: emptyUaHeaders(cinezoReferer(t)),
    timeout: 30000,
  });
  const qualities = data?.source?.qualities;
  if (!Array.isArray(qualities) || qualities.length === 0) return [];

  const serverLabel =
    sourceId === "sadie" ? "Sadie (Hindi)" : data?.source?.label || "Berlin";
  const isHindi = sourceId === "sadie";

  let subtitles: TextTracks | undefined;
  if (includeSubtitles && Array.isArray(data?.subtitles)) {
    const tracks: TextTracks = [];
    const seen = new Set<string>();
    for (const s of data.subtitles) {
      const uri = s?.file;
      if (!uri || typeof uri !== "string") continue;
      const type = (s?.type || "").toLowerCase();
      if (type && type !== "vtt" && !uri.toLowerCase().includes(".vtt")) continue;
      const language = normalizeLang(s?.label);
      const dedupe = `${language}|${uri}`;
      if (seen.has(dedupe)) continue;
      seen.add(dedupe);
      tracks.push({
        title: titleCase(language),
        language,
        type: "text/vtt",
        uri,
      });
      if (tracks.length >= 40) break;
    }
    if (tracks.length) subtitles = tracks;
  }

  const candidates = qualities
    .filter((q) => q && typeof q.url === "string" && q.url)
    .slice(0, 6);

  const streams: Stream[] = [];
  const seenUrls = new Set<string>();
  for (const q of candidates) {
    const link = q.url as string;
    if (seenUrls.has(link)) continue;
    seenUrls.add(link);
    const playable = await probe(
      providerContext,
      link,
      cinezoReferer(t),
      emptyUaHeaders(cinezoReferer(t)),
    );
    if (!playable) continue;
    const quality = qualityLabel(q.quality);
    streams.push({
      server: serverLabel,
      link,
      type: "hls",
      ...(quality ? { quality } : {}),
      tags: [
        ...(quality ? [`${quality}p`] : []),
        ...(isHindi ? ["Hindi audio"] : ["Berlin"]),
      ],
      ...(subtitles && streams.length === 0 ? { subtitles } : {}),
      // proxy1.flikhub.net 403s the browser UA — playback must send the
      // empty UA + Cinezo referer (verified live).
      headers: emptyUaHeaders(cinezoReferer(t)),
    });
  }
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
  void signal;

  const target = parseStreamLink(link);
  if (!target) {
    throw new Error(`FlikHub: unrecognized stream link "${link}"`);
  }

  const includeSubtitles = await getSetting(
    providerContext,
    "includeSubtitles",
    true,
  );
  const enableAnne = await getSetting(providerContext, "enableAnne", false);
  const enableFlikhub = await getSetting(
    providerContext,
    "enableFlikhub",
    false,
  );

  const streams: Stream[] = [];
  const errors: string[] = [];

  // Jennifer 4K (PunkFlix) — primary.
  try {
    const jennifer = await fetchJennifer(providerContext, target, includeSubtitles);
    if (jennifer) streams.push(jennifer);
    else errors.push("Jennifer: no HLS stream in response");
  } catch (e) {
    errors.push(`Jennifer: ${(e as Error)?.message ?? "unknown error"}`);
  }

  // Zendaya (Yenime DASH) — secondary; skipped for downloads.
  if (!isDownload) {
    try {
      const zendaya = await fetchZendaya(providerContext, target);
      if (zendaya) streams.push(zendaya);
      else errors.push("Zendaya: no manifest URL in response");
    } catch (e) {
      errors.push(`Zendaya: ${(e as Error)?.message ?? "unknown error"}`);
    }
  }

  // Anne (VidGold) — opt-in.
  if (enableAnne) {
    try {
      const anne = await fetchAnne(providerContext, target);
      if (anne) streams.push(anne);
      else errors.push("Anne: master playlist not served");
    } catch (e) {
      errors.push(`Anne: ${(e as Error)?.message ?? "unknown error"}`);
    }
  }

  // FlikHub servers (Berlin / Sadie Hindi) — opt-in, probed.
  if (enableFlikhub) {
    for (const sourceId of ["berlin", "sadie"] as const) {
      try {
        const found = await fetchFlikhubServer(
          providerContext,
          target,
          sourceId,
          includeSubtitles,
        );
        if (found.length) streams.push(...found);
        else errors.push(`${sourceId}: no playable quality`);
      } catch (e) {
        errors.push(
          `${sourceId}: ${(e as Error)?.message ?? "unknown error"}`,
        );
      }
    }
  }

  if (streams.length === 0) {
    const detail = errors.length ? ` (${errors.join("; ")})` : "";
    throw new Error(
      `FlikHub: no streaming source found for ${isTvTarget(target) ? `series ${target.id} S${target.season}E${target.episode}` : `movie ${target.id}`}${detail}`,
    );
  }
  return streams;
};
