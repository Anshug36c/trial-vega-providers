import { ProviderContext, Stream, TextTracks } from "../types";
import {
  getBoolSetting,
  parseBingeStreamLink,
  resolveTmdbId,
} from "./shared";

// BingeBang stream resolution (verified live 2026-12-21).
//
// The site's own playback is not drivable from a provider:
// the play pages (/movie/play/{slug}, /tv/play/{slug}/...)
// sit behind a Cloudflare interactive challenge, and the
// /api/player/sources + /api/download/links flows require a
// per-title ticket + Cloudflare Turnstile token minted in
// those pages. So the provider resolves the title to its
// TMDB id (meta/episodes embed either the TMDB id or a
// title+year query form in the opaque link; see shared.ts)
// and resolves playback through the public Cinezo-family
// backends by TMDB id — the identical, verified implementation
// used by the 7Movies/7Shows/Catflix providers:
//
//   Jennifer -> https://punkflix.net/{movie/{id}|tv/{id}/{s}/{e}}.json
//               JSON: stream.hls (media.punkflix.net signed HLS,
//               needs browser UA + Referer
//               https://player.cinezo.live/embed/...),
//               quality.resolution, audio[], subtitles[] (VTT).
//   Zendaya  -> https://proxy.yenime.net/{movie|tv}?id=&mode=json
//               &sources=zendaya&hevc=1
//               JSON: source.url = signed DASH manifest on the same
//               host. Requires an EMPTY User-Agent + Cinezo referer
//               (browser UA 403s). Returned as type "dash"; skipped
//               for downloads (download mode returns Jennifer only).
//
// PunkFlix/Yenime rate-limit shared IPs in bursts (429/403), so
// the JSON GETs retry once after 1.5s on a 429.
//
// Links handled here are opaque strings built by meta/episodes:
//   bingebang:movie:{tmdbId} | bingebang:movie:t:{title}:{year}
//   bingebang:tv:{tmdbId}:{season}:{episode}
//   bingebang:tv:t:{title}:{year}:{season}:{episode}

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
  return cleaned ? cleaned.charAt(0).toUpperCase() + cleaned.slice(1) : "Unknown";
}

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

// PunkFlix (429 plain-text "too many requests") rate-limits shared
// IPs in bursts. On a 429, wait briefly and retry once. Other
// failures propagate immediately (404 = title not indexed).
async function getJsonWith429Retry<T>(
  providerContext: ProviderContext,
  signal: AbortSignal | undefined,
  url: string,
  headers: Record<string, string>,
): Promise<T> {
  const attempt = () =>
    providerContext.axios.get<T>(url, { headers, signal, timeout: 30000 });
  try {
    return (await attempt()).data;
  } catch (e) {
    const status = (e as { response?: { status?: number } })?.response
      ?.status;
    if (status !== 429) throw e;
    await new Promise((resolve) => setTimeout(resolve, 1500));
    return (await attempt()).data;
  }
}

async function fetchJennifer(
  providerContext: ProviderContext,
  signal: AbortSignal | undefined,
  t: { id: string; season?: number; episode?: number },
  includeSubtitles: boolean,
): Promise<Stream | null> {
  const url = isTvTarget(t)
    ? `https://punkflix.net/tv/${t.id}/${t.season}/${t.episode}.json`
    : `https://punkflix.net/movie/${t.id}.json`;
  const data = await getJsonWith429Retry<JenniferResponse>(
    providerContext,
    signal,
    url,
    {
      ...browserHeaders(providerContext, cinezoReferer(t)),
      Accept: "application/json",
    },
  );
  const hlsUrl = data?.stream?.hls || data?.stream?.original;
  if (!hlsUrl || typeof hlsUrl !== "string") return null;
  if (!/\.m3u8(\?|$)/.test(hlsUrl)) return null;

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
        title: s.title || language,
        language,
        type: "text/vtt",
        uri,
      });
    }
    if (tracks.length) subtitles = tracks;
  }

  return {
    server: "Jennifer",
    link: hlsUrl,
    type: "hls",
    ...(tag ? { quality: tag } : {}),
    tags: [
      ...(tag ? [`${tag}p`] : []),
      ...audioLangs.map((l) => `${l} audio`),
    ],
    ...(subtitles ? { subtitles } : {}),
    // media.punkflix.net requires the browser UA + Cinezo referer
    // at playback time (verified live).
    headers: browserHeaders(providerContext, cinezoReferer(t)),
  };
}

async function fetchZendaya(
  providerContext: ProviderContext,
  signal: AbortSignal | undefined,
  t: { id: string; season?: number; episode?: number },
): Promise<Stream | null> {
  const url = isTvTarget(t)
    ? `https://proxy.yenime.net/tv?id=${t.id}&season=${t.season}&episode=${t.episode}&mode=json&sources=zendaya&hevc=1`
    : `https://proxy.yenime.net/movie?id=${t.id}&mode=json&sources=zendaya&hevc=1`;
  const data = await getJsonWith429Retry<YenimeResponse>(
    providerContext,
    signal,
    url,
    emptyUaHeaders(cinezoReferer(t)),
  );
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
  const parsed = parseBingeStreamLink(link);
  if (!parsed) {
    throw new Error(`BingeBang: unrecognized stream link "${link}"`);
  }
  let tmdbId = parsed.tmdbId;
  if (!tmdbId && parsed.title) {
    const resolved = await resolveTmdbId(
      providerContext,
      signal,
      parsed.type,
      parsed.title,
      parsed.year || "",
    ).catch(() => null);
    tmdbId = resolved?.tmdbId;
  }
  if (!tmdbId) {
    throw new Error(
      `BingeBang: could not resolve a TMDB title for "${parsed.title || link}"`,
    );
  }
  const target = {
    id: tmdbId,
    season: parsed.season,
    episode: parsed.episode,
  };

  const includeSubtitles = await getBoolSetting(
    providerContext,
    "includeSubtitles",
    true,
  );

  const streams: Stream[] = [];
  const errors: string[] = [];

  // Jennifer (PunkFlix HLS) — primary streaming source.
  try {
    const jennifer = await fetchJennifer(
      providerContext,
      signal,
      target,
      includeSubtitles,
    );
    if (jennifer) streams.push(jennifer);
    else errors.push("Jennifer: no HLS stream in response");
  } catch (e) {
    errors.push(`Jennifer: ${(e as Error)?.message ?? "unknown error"}`);
  }

  // Zendaya (Yenime DASH) — secondary streaming source (skipped
  // for downloads).
  if (!isDownload) {
    try {
      const zendaya = await fetchZendaya(providerContext, signal, target);
      if (zendaya) streams.push(zendaya);
      else errors.push("Zendaya: no manifest URL in response");
    } catch (e) {
      errors.push(`Zendaya: ${(e as Error)?.message ?? "unknown error"}`);
    }
  }

  if (streams.length === 0) {
    const detail = errors.length ? ` (${errors.join("; ")})` : "";
    throw new Error(
      `BingeBang: no streaming source found for ${
        isTvTarget(target)
          ? `series ${target.id} S${target.season}E${target.episode}`
          : `movie ${target.id}`
      }${detail}`,
    );
  }
  return streams;
};
