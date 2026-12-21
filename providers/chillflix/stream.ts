import { ProviderContext, Stream, TextTracks } from "../types";
import {
  DEFAULT_BASE,
  getBoolSetting,
  getPlayerBase,
  parseStreamLink,
} from "./shared";

// Chillflix stream resolution via the site's own player
// backend (verified live 2026-12-21):
//
//   GET https://www.chillflix.pw/api/cinepro/sources
//       ?type={movie|tv}&tmdbId={id}[&season=&episode=]
//   -> { sources: [{ url, type: "hls", quality: "2160p"|"1080p"|
//        "720p"|"480p"|"Auto", provider: { id, name },
//        audioTracks: [{ id, language, label }] }],
//        subtitles: [...], total, ... }
//
// Source urls point at the site's own signed proxy
// (www.chillflix.pw/api/cinepro/proxy?px=..&pt=.. JWT, ~3h
// expiry) and serve playlists directly — no special playback
// headers required (plain browser UA + site Referer used).
//
// Cold titles: the first call for an uncached title makes
// the backend scrape its providers (7-13s server-side); the
// HTTP response can come back with few/no sources while the
// scrape warms in the background. When no sources are
// returned the call is retried twice with a short pause.
//
// Links handled here are opaque strings built by meta/episodes:
//   chillflix:movie:{tmdbId}
//   chillflix:tv:{tmdbId}:{season}:{episode}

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

function mapSubtitles(
  playerBase: string,
  subs?: CineproSubtitle[],
): TextTracks | undefined {
  if (!Array.isArray(subs) || subs.length === 0) return undefined;
  const tracks: TextTracks = [];
  const seen = new Set<string>();
  for (const s of subs) {
    const raw = s?.url || s?.file || s?.path || "";
    if (!raw || typeof raw !== "string") continue;
    const uri = absoluteUrl(playerBase, raw);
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

async function fetchCineproSources(
  providerContext: ProviderContext,
  signal: AbortSignal | undefined,
  playerBase: string,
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
      Referer: `${DEFAULT_BASE}/`,
      Accept: "application/json",
    },
    signal,
    timeout: 45000,
  });
  return data;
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
    throw new Error(`Chillflix: unrecognized stream link "${link}"`);
  }
  const isTv =
    typeof parsed.season === "number" && typeof parsed.episode === "number";
  const kind: "movie" | "tv" = isTv ? "tv" : "movie";

  const playerBase = await getPlayerBase(providerContext);
  const includeSubtitles = await getBoolSetting(
    providerContext,
    "includeSubtitles",
    true,
  );

  // Cold titles warm asynchronously server-side; retry a
  // couple of times when the first response has no sources.
  let data: CineproResponse | null = null;
  let lastError: string | null = null;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      data = await fetchCineproSources(
        providerContext,
        signal,
        playerBase,
        kind,
        parsed.id,
        parsed.season,
        parsed.episode,
      );
      if (Array.isArray(data?.sources) && data.sources.length > 0) break;
      lastError = "no sources returned yet";
    } catch (e) {
      lastError = (e as Error)?.message ?? "unknown error";
      data = null;
    }
    if (attempt < 2) {
      await new Promise((r) => setTimeout(r, 2500));
    }
  }

  const sources = Array.isArray(data?.sources) ? data.sources : [];
  const subtitles = includeSubtitles
    ? mapSubtitles(playerBase, data?.subtitles)
    : undefined;

  const streams: Stream[] = [];
  const seen = new Set<string>();
  for (const src of sources) {
    const url = src?.url;
    if (!url || typeof url !== "string" || !/^https:\/\//i.test(url)) {
      continue;
    }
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
          .filter(
            (v, i, arr) => v && v !== "Unknown" && arr.indexOf(v) === i,
          )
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

  if (streams.length === 0) {
    const targetLabel = isTv
      ? `series ${parsed.id} S${parsed.season}E${parsed.episode}`
      : `movie ${parsed.id}`;
    throw new Error(
      `Chillflix: no streaming source found for ${targetLabel}` +
        (lastError ? ` (${lastError})` : ""),
    );
  }
  return streams;
};
