import { ProviderContext, Stream, TextTracks } from "../types";
import {
  getBoolSetting,
  getPlayerBase,
  getScrapperBase,
  getSiteBase,
  parseStreamLink,
} from "./shared";

// MoanaTV stream resolution (verified live 2026-12-21):
//
// Primary — the rivestream scrapper the site's player
// queries directly for its Citadel/Vanguard servers
// (useStreamSources in the site bundle):
//   GET https://scrapper.rivestream.app/api/provider
//       ?provider={citadel|vanguard}&id={tmdbId}
//       [&season=&episode=]
//   -> { data: { sources: [{ url, quality: "720p | English",
//        source: "Citadel", format: "hls" }],
//        captions: [{ file, label, language, type }] } }
// Source urls are signed HLS playlists (img1.hscow.com /
// img1.fcxmb.com families) per quality x audio-language.
// Citadel is tried first, then Vanguard. (The site's own
// /api/v/* server-list lookups require a Turnstile pass
// token — HTTP 403 {"error":"pass"} without one — so they
// are not driven here; the scrapper path is the same one
// the player uses for direct-from-browser lookups.)
//
// Fallback — the farm's cinepro backend (same operator as
// Chillflix), verified live:
//   GET https://www.chillflix.pw/api/cinepro/sources
//       ?type={movie|tv}&tmdbId={id}[&season=&episode=]
// Cold cinepro titles warm asynchronously; retried twice.
//
// Links handled here are opaque strings built by meta/episodes:
//   moanatv:movie:{tmdbId}
//   moanatv:tv:{tmdbId}:{season}:{episode}

interface ScrapperSource {
  url?: string;
  quality?: string;
  source?: string;
  format?: string;
}

interface ScrapperCaption {
  file?: string;
  url?: string;
  label?: string;
  language?: string;
  type?: string;
}

interface ScrapperResponse {
  data?: {
    sources?: ScrapperSource[];
    captions?: ScrapperCaption[];
  } | null;
  error?: string;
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

function mapCaptions(
  base: string,
  captions?: (ScrapperCaption | CineproSubtitle)[],
): TextTracks | undefined {
  if (!Array.isArray(captions) || captions.length === 0) return undefined;
  const tracks: TextTracks = [];
  const seen = new Set<string>();
  for (const c of captions) {
    const raw =
      (c as ScrapperCaption)?.file || (c as CineproSubtitle)?.url || "";
    if (!raw || typeof raw !== "string") continue;
    const uri = absoluteUrl(base, raw);
    const language = normalizeLang(
      (c as ScrapperCaption)?.language ||
        (c as CineproSubtitle)?.language ||
        (c as ScrapperCaption)?.label,
    );
    const dedupe = `${language}|${uri}`;
    if (seen.has(dedupe)) continue;
    seen.add(dedupe);
    const labelText =
      (c as ScrapperCaption)?.label || (c as CineproSubtitle)?.title;
    tracks.push({
      title: (typeof labelText === "string" && labelText.trim()) || language,
      language,
      type: /\.srt(?:[?#]|$)/i.test(uri)
        ? "application/x-subrip"
        : "text/vtt",
      uri,
    });
  }
  return tracks.length ? tracks : undefined;
}

async function fetchScrapperStreams(
  providerContext: ProviderContext,
  signal: AbortSignal | undefined,
  scrapperBase: string,
  siteBase: string,
  provider: "citadel" | "vanguard",
  kind: "movie" | "tv",
  tmdbId: string,
  includeSubtitles: boolean,
  season?: number,
  episode?: number,
): Promise<Stream[]> {
  const params: Record<string, string> = { provider, id: tmdbId };
  if (kind === "tv") {
    params.season = String(season ?? 1);
    params.episode = String(episode ?? 1);
  }
  const query = new URLSearchParams(params).toString();
  const { data } = await providerContext.axios.get<ScrapperResponse>(
    `${scrapperBase}/api/provider?${query}`,
    {
      headers: {
        ...providerContext.commonHeaders,
        Referer: `${siteBase}/`,
        Accept: "application/json",
      },
      signal,
      timeout: 30000,
    },
  );
  const sources = Array.isArray(data?.data?.sources)
    ? data.data.sources
    : [];
  const subtitles = includeSubtitles
    ? mapCaptions(scrapperBase, data?.data?.captions)
    : undefined;

  const streams: Stream[] = [];
  const seen = new Set<string>();
  for (const src of sources) {
    const url = src?.url;
    if (!url || typeof url !== "string" || !/^https:\/\//i.test(url)) {
      continue;
    }
    // Anti-scrape decoy returned by the server-mediated
    // path (never observed from the direct scrapper, but
    // guard anyway).
    if (/watch-on-moanatv/i.test(url)) continue;
    const serverName =
      (typeof src?.source === "string" && src.source) ||
      (provider === "vanguard" ? "Vanguard" : "Citadel");
    const qualityStr = typeof src?.quality === "string" ? src.quality : "";
    const langPart = qualityStr.split("|")[1]?.trim();
    const langName = langPart ? normalizeLang(langPart) : null;
    const q = qualityTag(qualityStr);
    const stype =
      src?.format === "mp4" || /\.mp4(?:[?#]|$)/i.test(url) ? "mp4" : "hls";
    const dedupe = `${serverName}|${q || ""}|${langName || ""}|${stype}`;
    if (seen.has(dedupe)) continue;
    seen.add(dedupe);
    streams.push({
      server: serverName,
      link: url,
      type: stype,
      ...(q ? { quality: q } : {}),
      tags: langName && langName !== "Unknown" ? [`${langName} audio`] : [],
      ...(subtitles ? { subtitles } : {}),
    });
    if (streams.length >= 6) break;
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
  const params: Record<string, string> = { type: kind, tmdbId };
  if (kind === "tv") {
    params.season = String(season ?? 1);
    params.episode = String(episode ?? 1);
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
      tags: audioLangs.map((l) => `${l} audio`),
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
    throw new Error(`MoanaTV: unrecognized stream link "${link}"`);
  }
  const isTv =
    typeof parsed.season === "number" && typeof parsed.episode === "number";
  const kind: "movie" | "tv" = isTv ? "tv" : "movie";
  const targetLabel = isTv
    ? `series ${parsed.id} S${parsed.season}E${parsed.episode}`
    : `movie ${parsed.id}`;

  const siteBase = await getSiteBase(providerContext);
  const scrapperBase = await getScrapperBase(providerContext);
  const playerBase = await getPlayerBase(providerContext);
  const includeSubtitles = await getBoolSetting(
    providerContext,
    "includeSubtitles",
    true,
  );

  const errors: string[] = [];
  for (const provider of ["citadel", "vanguard"] as const) {
    try {
      const streams = await fetchScrapperStreams(
        providerContext,
        signal,
        scrapperBase,
        siteBase,
        provider,
        kind,
        parsed.id,
        includeSubtitles,
        parsed.season,
        parsed.episode,
      );
      if (streams.length > 0) return streams;
      errors.push(`${provider}: no sources`);
    } catch (e) {
      errors.push(`${provider}: ${(e as Error)?.message ?? "unknown error"}`);
    }
  }

  // Fallback: farm cinepro backend (cold titles retry).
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
        ? mapCaptions(playerBase, data?.subtitles)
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
  errors.push(`cinepro: ${cineproError ?? "none"}`);

  throw new Error(
    `MoanaTV: no streaming source found for ${targetLabel} (${errors.join("; ")})`,
  );
};
