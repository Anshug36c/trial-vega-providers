import { ProviderContext, Stream, TextTracks } from "../types";
import {
  getBoolSetting,
  getPlayerBase,
  getSiteBase,
  parseStreamLink,
} from "./shared";

// Flickystream stream resolution (verified live 2026-12-21).
//
// The site's own playback (GET /api/catalog/playback/...
// -> vidcore/vidlink/vidy/vidbolt/vidsrc/vidrock embed
// urls) is iframe-only: the embed pages carry no static
// m3u8 (playlists load via JS at runtime), so there is no
// playable media url to hand the app player. Playback is
// therefore resolved by TMDB id through public backends,
// in order:
//
//   1. CinePro -> https://www.chillflix.pw/api/cinepro/sources
//      ?type=&tmdbId=[&season=&episode=] (signed proxy HLS,
//      verified live; retried twice on cold titles).
//   2. Jennifer -> https://punkflix.net/{movie/{id}|tv/{id}/{s}/{e}}.json
//      (signed HLS; browser UA + Cinezo referer).
//   3. Zendaya -> https://proxy.yenime.net/{movie|tv}?id=&mode=json
//      &sources=zendaya&hevc=1 (signed DASH; empty UA +
//      Cinezo referer; skipped in download mode).
//
// Links handled here are opaque strings built by meta/episodes:
//   flickystream:movie:{tmdbId}
//   flickystream:tv:{tmdbId}:{season}:{episode}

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

function cineproQualityTag(quality?: string): string | undefined {
  const m = (quality ?? "").match(/(\d{3,4})/);
  if (!m) return undefined;
  const n = parseInt(m[1], 10);
  if (n >= 2160) return "2160";
  if (n >= 1080) return "1080";
  if (n >= 720) return "720";
  if (n >= 480) return "480";
  return "360";
}

function cineproAbsoluteUrl(base: string, value: string): string {
  if (/^https?:\/\//i.test(value)) return value;
  return value.startsWith("/") ? `${base}${value}` : `${base}/${value}`;
}

function cineproSubtitles(
  base: string,
  subs?: CineproSubtitle[],
): TextTracks | undefined {
  if (!Array.isArray(subs) || subs.length === 0) return undefined;
  const tracks: TextTracks = [];
  const seen = new Set<string>();
  for (const s of subs) {
    const raw = s?.url || s?.file || s?.path || "";
    if (!raw || typeof raw !== "string") continue;
    const uri = cineproAbsoluteUrl(base, raw);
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

async function fetchCineproStreams(
  providerContext: ProviderContext,
  signal: AbortSignal | undefined,
  playerBase: string,
  siteBase: string,
  t: { id: string; season?: number; episode?: number },
  includeSubtitles: boolean,
): Promise<Stream[]> {
  const isTv = isTvTarget(t);
  const params: Record<string, string> = {
    type: isTv ? "tv" : "movie",
    tmdbId: t.id,
  };
  if (isTv) {
    params.season = String(t.season ?? 1);
    params.episode = String(t.episode ?? 1);
  }
  const query = new URLSearchParams(params).toString();
  const { data } = await providerContext.axios.get<CineproResponse>(
    `${playerBase}/api/cinepro/sources?${query}`,
    {
      headers: {
        ...providerContext.commonHeaders,
        Referer: `${siteBase}/`,
        Accept: "application/json",
      },
      signal,
      timeout: 45000,
    },
  );
  const subtitles = includeSubtitles
    ? cineproSubtitles(playerBase, data?.subtitles)
    : undefined;
  const streams: Stream[] = [];
  const seen = new Set<string>();
  for (const src of Array.isArray(data?.sources) ? data.sources : []) {
    const url = src?.url;
    if (!url || !/^https:\/\//i.test(url)) continue;
    const serverName =
      (typeof src?.provider?.name === "string" && src.provider.name) ||
      (typeof src?.provider?.id === "string" && src.provider.id) ||
      "CinePro";
    const q = cineproQualityTag(src?.quality);
    const stype =
      src?.type === "mp4" || src?.type === "webm" ? src.type : "hls";
    const dedupe = `${serverName}|${q || ""}|${stype}`;
    if (seen.has(dedupe)) continue;
    seen.add(dedupe);
    const audioLangs = Array.isArray(src?.audioTracks)
      ? src.audioTracks
          .map((a) => normalizeLang(a?.language || a?.label))
          .filter((v, i, arr) => v && v !== "Unknown" && arr.indexOf(v) === i)
      : [];
    streams.push({
      server: serverName,
      link: url,
      type: stype,
      ...(q ? { quality: q } : {}),
      tags: [
        ...(src?.quality ? [src.quality] : []),
        ...audioLangs.map((l) => `${l} audio`),
      ],
      ...(subtitles ? { subtitles } : {}),
    });
    if (streams.length >= 6) break;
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
  void type;
  const parsed = parseStreamLink(link);
  if (!parsed) {
    throw new Error(`Flickystream: unrecognized stream link "${link}"`);
  }
  const target = {
    id: parsed.id,
    season: parsed.season,
    episode: parsed.episode,
  };
  const includeSubtitles = await getBoolSetting(
    providerContext,
    "includeSubtitles",
    true,
  );
  const siteBase = await getSiteBase(providerContext);
  const playerBase = await getPlayerBase(providerContext);

  const errors: string[] = [];

  // CinePro (signed proxy HLS) — primary. Cold titles warm
  // asynchronously server-side; retry twice with a pause.
  let cineproError: string | null = null;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const streams = await fetchCineproStreams(
        providerContext,
        signal,
        playerBase,
        siteBase,
        target,
        includeSubtitles,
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
  errors.push(`CinePro: ${cineproError ?? "none"}`);

  const streams: Stream[] = [];

  // Jennifer (PunkFlix HLS) — fallback.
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

  // Zendaya (Yenime DASH) — fallback (skipped for downloads).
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
    throw new Error(
      `Flickystream: no streaming source found for ${
        isTvTarget(target)
          ? `series ${target.id} S${target.season}E${target.episode}`
          : `movie ${target.id}`
      } (${errors.join("; ")})`,
    );
  }
  return streams;
};
