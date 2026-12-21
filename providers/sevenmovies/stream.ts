import { ProviderContext, Stream, TextTracks } from "../types";
import {
  getApiBase,
  getBoolSetting,
  parseStreamLink,
} from "./shared";

// 7Movies stream resolution (verified live 2026-12-21).
//
// The site's own player is a custom Vidrift embed
// (embed.vidrift.net/embed2/play#type=...&waitForGrant=1) gated by a
// per-title playback token minted at POST /api/playback-token. That
// token exchange needs a full browser header set, and the resulting
// /api/boot/* calls are Cloudflare-403'd for non-browser clients —
// so the provider does not drive the Vidrift player. Instead it
// resolves the same title through the public backends behind the
// site's listed fallback embeds (the Cinezo player family, whose
// URL templates were extracted from the player bundle — see the
// arrowtv provider) plus the site's own direct-file downloads:
//
//   Jennifer -> https://punkflix.net/{movie/{id}|tv/{id}/{s}/{e}}.json
//               JSON: stream.hls (media.punkflix.net signed HLS,
//               needs browser UA + Referer
//               https://player.cinezo.live/embed/...),
//               quality.resolution, audio[], subtitles[] (VTT).
//               Requires the Cinezo referer (403 without it).
//   Zendaya  -> https://proxy.yenime.net/{movie|tv}?id=&mode=json
//               &sources=zendaya&hevc=1
//               JSON: source.url = signed DASH manifest on the same
//               host. Requires an EMPTY User-Agent + Cinezo referer
//               (browser UA 403s). Returned as type "dash"; skipped
//               for downloads.
//   Direct   -> GET /api/downloads?id=&type=[&season&episode]
//               -> {rows:[{file,quality,size,languages,tags,source,
//                           token}]}
//               GET /api/downloads/file?t={token} -> {url}
//               Presigned Cloudflare R2 .mkv URL (multi-audio
//               4KHDHub releases; GET+Range verified 206). Tokens
//               are single-title and expire — minted fresh per call.
//               These are the only sources used in download mode.
//
// Order (normal playback): Jennifer, Zendaya, then direct files.
// The VidQueen/Cinezo/Vidy/Atlantic/VidBolt/Vidly embeds listed on
// the site are iframe pages, not direct media, so they are not
// returned here (Jennifer/Zendaya already cover their backends).
//
// Links handled here are opaque strings built by meta/episodes:
//   sevenmovies:movie:{tmdbId}
//   sevenmovies:tv:{tmdbId}:{season}:{episode}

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

interface DownloadRow {
  file?: string;
  quality?: string;
  size?: string;
  bytes?: number;
  languages?: string[];
  tags?: string[];
  source?: string;
  token?: string;
}

interface DownloadsResponse {
  rows?: DownloadRow[];
}

interface DownloadFileResponse {
  url?: string;
  error?: string;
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

function normalizeQuality(raw: string | undefined): string | undefined {
  if (!raw) return undefined;
  const m = raw.trim().match(/^(\d{3,4})p?$/i);
  return m ? m[1] : undefined;
}

// Map BCP-47-ish / ISO-639 codes and display labels to subtitle
// language metadata Vega understands. Returns the display name.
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
  // e.g. "Arabic2" / "english-forced" -> strip trailing digits/tags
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

// PunkFlix (429 plain-text "too many requests") and the downloads
// endpoints rate-limit shared IPs in bursts. On a 429, wait briefly
// and retry the request once before giving up. Other failures
// propagate immediately (404 = title not indexed on that backend).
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

function directServerLabel(row: DownloadRow): string {
  const source = (row.source || "").trim();
  if (!source) return "Direct";
  if (source.toLowerCase() === "4khdhub") return "4KHDHub";
  return source.charAt(0).toUpperCase() + source.slice(1);
}

// The /api/downloads/file token exchange is rate-limited per IP
// (HTTP 429 "Too many requests" under burst/parallel calls —
// verified live). Token exchanges are therefore done sequentially,
// cached in-module for 30 minutes (the presigned URLs themselves
// live 5h), and retried once after a short pause on 429.
const directUrlCache = new Map<string, { url: string; expiresAt: number }>();

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function exchangeDownloadToken(
  providerContext: ProviderContext,
  signal: AbortSignal | undefined,
  base: string,
  token: string,
): Promise<string | null> {
  const cached = directUrlCache.get(token);
  if (cached && cached.expiresAt > Date.now()) return cached.url;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await providerContext.axios.get<DownloadFileResponse>(
        `${base}/api/downloads/file`,
        {
          params: { t: token },
          headers: {
            ...providerContext.commonHeaders,
            Accept: "application/json",
          },
          signal,
          timeout: 30000,
          validateStatus: () => true,
        },
      );
      const url = res.data?.url;
      if (
        res.status >= 200 &&
        res.status < 300 &&
        typeof url === "string" &&
        url
      ) {
        directUrlCache.set(token, {
          url,
          expiresAt: Date.now() + 30 * 60 * 1000,
        });
        return url;
      }
      if (res.status === 429 && attempt === 0) {
        await delay(800);
        continue;
      }
      return null;
    } catch {
      return null;
    }
  }
  return null;
}

async function fetchDirectFiles(
  providerContext: ProviderContext,
  signal: AbortSignal | undefined,
  t: { id: string; season?: number; episode?: number },
  forDownload: boolean,
): Promise<Stream[]> {
  const base = await getApiBase(providerContext);
  const params: Record<string, string> = isTvTarget(t)
    ? {
        id: t.id,
        type: "tv",
        season: String(t.season),
        episode: String(t.episode),
      }
    : { id: t.id, type: "movie" };

  const listRes = await providerContext.axios.get<DownloadsResponse>(
    `${base}/api/downloads`,
    {
      params,
      headers: {
        ...providerContext.commonHeaders,
        Accept: "application/json",
      },
      signal,
      timeout: 30000,
      validateStatus: () => true,
    },
  );
  if (listRes.status === 404) return [];
  if (listRes.status < 200 || listRes.status >= 300) {
    throw new Error(`downloads HTTP ${listRes.status}`);
  }
  const rows = Array.isArray(listRes.data?.rows) ? listRes.data.rows : [];
  const withTokens = rows.filter(
    (r) => r && typeof r.token === "string" && r.token,
  );
  if (withTokens.length === 0) return [];

  // In normal playback mode only the best file per quality (up to
  // two qualities) is appended — the site lists many same-quality
  // variants, and each token exchange counts against the endpoint's
  // rate limit. Download mode returns up to six rows as listed.
  let candidates: DownloadRow[];
  if (forDownload) {
    candidates = withTokens.slice(0, 6);
  } else {
    candidates = [];
    const seenQualities = new Set<string>();
    for (const row of withTokens) {
      const key = normalizeQuality(row.quality) ?? row.quality ?? row.file ?? "";
      if (seenQualities.has(key)) continue;
      seenQualities.add(key);
      candidates.push(row);
      if (candidates.length >= 2) break;
    }
  }

  const streams: Stream[] = [];
  for (const row of candidates) {
    const url = await exchangeDownloadToken(
      providerContext,
      signal,
      base,
      row.token as string,
    );
    if (!url) continue;
    const quality = normalizeQuality(row.quality);
    const tags: string[] = [];
    if (quality) tags.push(`${quality}p`);
    if (row.size) tags.push(row.size);
    if (Array.isArray(row.languages) && row.languages.length) {
      tags.push(`${row.languages.join("+")} audio`);
    }
    if (Array.isArray(row.tags)) tags.push(...row.tags);
    streams.push({
      server: directServerLabel(row),
      link: url,
      type: "http",
      ...(quality ? { quality } : {}),
      ...(tags.length ? { tags } : {}),
      // Presigned R2 URL — no special playback headers needed
      // (GET + Range verified; HEAD is 403 on R2 presign).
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
  void type;
  const target = parseStreamLink(link);
  if (!target) {
    throw new Error(`7Movies: unrecognized stream link "${link}"`);
  }

  const includeSubtitles = await getBoolSetting(
    providerContext,
    "includeSubtitles",
    true,
  );
  const enableDirectFiles = await getBoolSetting(
    providerContext,
    "enableDirectFiles",
    true,
  );

  const streams: Stream[] = [];
  const errors: string[] = [];

  if (!isDownload) {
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

    // Zendaya (Yenime DASH) — secondary streaming source.
    try {
      const zendaya = await fetchZendaya(providerContext, signal, target);
      if (zendaya) streams.push(zendaya);
      else errors.push("Zendaya: no manifest URL in response");
    } catch (e) {
      errors.push(`Zendaya: ${(e as Error)?.message ?? "unknown error"}`);
    }
  }

  // Direct files (site downloads API). In download mode these are
  // the only sources; in normal playback they are appended after
  // the streaming sources when enabled.
  if (isDownload || enableDirectFiles) {
    try {
      const direct = await fetchDirectFiles(
        providerContext,
        signal,
        target,
        !!isDownload,
      );
      if (direct.length) streams.push(...direct);
      else errors.push("Direct files: no download rows");
    } catch (e) {
      errors.push(
        `Direct files: ${(e as Error)?.message ?? "unknown error"}`,
      );
    }
  }

  if (streams.length === 0) {
    const detail = errors.length ? ` (${errors.join("; ")})` : "";
    throw new Error(
      `7Movies: no streaming source found for ${
        isTvTarget(target)
          ? `series ${target.id} S${target.season}E${target.episode}`
          : `movie ${target.id}`
      }${detail}`,
    );
  }
  return streams;
};
