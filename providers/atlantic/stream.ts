import { ProviderContext, Stream, TextTracks } from "../types";
import {
  getBoolSetting,
  getStreamTimeout,
  parameterized,
  parseStreamLink,
} from "./shared";

interface JenniferJson {
  stream?: {
    hls?: string;
    quality?: { resolution?: string };
    audio?: { lang?: string }[];
    subtitles?: { lang?: string; url?: string; type?: string }[];
  };
  metadata?: { title?: string };
}

interface ZendayaJson {
  source?: { url?: string };
  [key: string]: unknown;
}

const JENNIFER_BASE = "https://punkflix.net";
const ZENDAYA_BASE = "https://proxy.yenime.net";

// Mirrors the PunkFlix playback requirement proven in the
// sevenmovies/7shows providers: browser UA + Cinezo embed referer.
const CINEZO_PLAYER_REFERER = "https://player.cinezo.live/embed";

// Site-branded playback headers (copied from the Atlantic SPA
// bundle: ov = { Referer: "https://vixsrc.to/" }).
const VIXSRC_REFERER = "https://vixsrc.to/";

// ----- site "Stellar" (vixsrc.to) resolver, copied from the
// Atlantic bundle (function Y0e + helpers H0e/q0e/Ym/K0e) -----

function ymExtract(o: string, key: string): string {
  let n = o.indexOf(key);
  if (n < 0) return "";
  for (n += key.length; n < o.length && (o[n] === "'" || o[n] === '"'); ) n += 1;
  for (; n < o.length && o[n] !== ":"; ) n += 1;
  for (n < o.length && (n += 1); n < o.length && /\s/.test(o[n]); ) n += 1;
  if (n >= o.length || (o[n] !== "'" && o[n] !== '"')) return "";
  const d = o[n];
  n += 1;
  let m = "";
  for (; n < o.length && o[n] !== d; ) m += o[n], n += 1;
  return m;
}

function masterPlaylistInner(html: string): string | null {
  const e = html.indexOf("window.masterPlaylist");
  if (e < 0) return null;
  const n = html.indexOf("{", e);
  if (n < 0) return null;
  let d = 0;
  let m = n;
  for (let y = n; y < html.length; y += 1) {
    if (html[y] === "{") d += 1;
    else if (html[y] === "}" && (d -= 1, d === 0)) {
      m = y;
      break;
    }
  }
  return html.slice(n + 1, m);
}

function paramsInner(o: string): string {
  const e = o.indexOf("params");
  if (e < 0) return o;
  const n = o.indexOf("{", e);
  if (n < 0) return o;
  const d = o.indexOf("}", n);
  if (d < 0) return o;
  return o.slice(n + 1, d);
}

function canPlayFhd(html: string, srcPath: string): boolean {
  let n = srcPath.includes("canPlayFHD=1");
  const marker = "window.canPlayFHD";
  const m = html.indexOf(marker);
  if (m >= 0) {
    let y = m + marker.length;
    for (; y < html.length && ` \t\r =`.includes(html[y]); ) y += 1;
    n = y < html.length && html.startsWith("true", y);
  }
  return n;
}

async function stellarResolve(
  providerContext: ProviderContext,
  signal: AbortSignal | undefined,
  path: string,
): Promise<string | null> {
  // Step 1: JSON { src } from vixsrc.
  const r1 = await providerContext.axios.get<{ src?: string }>(
    `https://vixsrc.to${path}`,
    {
      headers: {
        ...providerContext.commonHeaders,
        Referer: VIXSRC_REFERER,
        Accept: "application/json, text/plain, */*",
      },
      signal,
      timeout: getStreamTimeout(),
      responseType: "json",
    },
  );
  if (r1.status !== 200 || typeof r1.data !== "object" || r1.data === null) {
    return null;
  }
  const src = typeof r1.data.src === "string" ? r1.data.src : "";
  if (!src) return null;

  // Step 2: embed page HTML carrying window.masterPlaylist.
  const r2 = await providerContext.axios.get<string>(
    `https://vixsrc.to${src}`,
    {
      headers: {
        ...providerContext.commonHeaders,
        Referer: VIXSRC_REFERER,
        "Accept-Language": "en-US,en;q=0.9",
        Accept:
          "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
      },
      signal,
      timeout: getStreamTimeout(),
      responseType: "text",
    },
  );
  const html = typeof r2.data === "string" ? r2.data : "";
  if (r2.status !== 200 || !html) return null;

  const inner = masterPlaylistInner(html);
  if (inner === null) return null;
  const params = paramsInner(inner);
  const url = ymExtract(inner, "url");
  const token = ymExtract(params, "token");
  const expires = ymExtract(params, "expires");
  const asn = ymExtract(params, "asn");
  if (!url || !token || !expires) return null;
  let oe = `${url}${url.includes("?") ? "&" : "?"}token=${token}&expires=${expires}`;
  if (asn) oe += `&asn=${asn}`;
  if (canPlayFhd(html, src)) oe += "&h=1";
  oe += "&lang=en";
  return oe;
}

// ----- shared fetch helpers -----

async function getJsonWith429Retry<T>(
  providerContext: ProviderContext,
  url: string,
  headers: Record<string, string>,
  signal: AbortSignal | undefined,
): Promise<T> {
  try {
    const { data } = await providerContext.axios.get<T>(url, {
      headers,
      signal,
      timeout: getStreamTimeout(),
      responseType: "json",
    });
    return data;
  } catch (e) {
    const status = (e as { response?: { status?: number } })?.response?.status;
    if (status !== 429) throw e;
    await new Promise((r) => setTimeout(r, 1500));
    const { data } = await providerContext.axios.get<T>(url, {
      headers,
      signal,
      timeout: getStreamTimeout(),
      responseType: "json",
    });
    return data;
  }
}

function resolutionLabel(res: string | undefined): string {
  if (!res) return "";
  const n = parseInt(res.replace(/\D/g, ""), 10);
  if (!n) return "";
  if (n >= 3840) return "2160p";
  if (n >= 1920) return "1080p";
  if (n >= 1280) return "720p";
  if (n >= 854) return "480p";
  if (n >= 640) return "360p";
  return `${n}p`;
}

export const getStream = async function ({
  providerContext,
  link,
  type,
  signal,
  isDownload,
}: {
  providerContext: ProviderContext;
  link: string;
  type: "movie" | "series";
  signal: AbortSignal;
  isDownload?: boolean;
}): Promise<Stream[]> {
  const parsed = parseStreamLink(link);
  if (!parsed) {
    throw new Error(`Atlantic: malformed stream link "${link}"`);
  }

  const includeSubtitles = await getBoolSetting(
    providerContext,
    "includeSubtitles",
    true,
  );

  const streams: Stream[] = [];
  const notes: string[] = [];

  const isMovie = parsed.season === undefined;
  const kind = isMovie ? "movie" : "tv";

  // 1) Site-branded source: Stellar (vixsrc.to) — the site's own
  //    primary resolver. May be Cloudflare-challenged from some
  //    networks; fall through to Jennifer/Zendaya if so.
  try {
    const path = isMovie
      ? `/api/movie/${parsed.id}`
      : `/api/tv/${parsed.id}/${parsed.season}/${parsed.episode}`;
    const url = await stellarResolve(providerContext, signal, path);
    if (url) {
      streams.push({
        server: "Stellar",
        link: url,
        type: "hls",
        quality: resolutionLabel(undefined),
        headers: {
          ...providerContext.commonHeaders,
          Referer: VIXSRC_REFERER,
        },
      });
    } else {
      notes.push("Stellar: no source");
    }
  } catch (e) {
    notes.push(
      `Stellar: ${
        (e as { response?: { status?: number }; message?: string })?.response
          ?.status ??
        (e as Error).message ??
        "failed"
      }`,
    );
  }

  // 2) Jennifer (PunkFlix HLS) — proven browser-UA + Cinezo-referer
  //    recipe (see sevenmovies stream.ts).
  try {
    const jenniferUrl = isMovie
      ? `${JENNIFER_BASE}/movie/${parsed.id}.json`
      : `${JENNIFER_BASE}/tv/${parsed.id}/${parsed.season}/${parsed.episode}.json`;
    const referer = isMovie
      ? `${CINEZO_PLAYER_REFERER}/movie/${parsed.id}`
      : `${CINEZO_PLAYER_REFERER}/tv/${parsed.id}/${parsed.season}/${parsed.episode}`;
    const data = await getJsonWith429Retry<JenniferJson>(
      providerContext,
      jenniferUrl,
      {
        ...providerContext.commonHeaders,
        Referer: referer,
        Accept: "application/json, text/plain, */*",
      },
      signal,
    );
    const hls = data?.stream?.hls;
    if (!hls || !/\.m3u8($|[?#])/.test(hls)) {
      throw new Error("Jennifer returned no HLS");
    }
    const subtitles: TextTracks = [];
    if (includeSubtitles && data?.stream?.subtitles) {
      for (const s of data.stream.subtitles) {
        if (s?.url) {
          subtitles.push({
            title: s.lang || "und",
            language: s.lang || "und",
            type: "text/vtt",
            uri: s.url,
          });
        }
      }
    }
    streams.push({
      server: "Jennifer",
      link: hls,
      type: "hls",
      quality: resolutionLabel(data?.stream?.quality?.resolution),
      subtitles: subtitles.length ? subtitles : undefined,
      headers: {
        ...providerContext.commonHeaders,
        Referer: referer,
      },
    });
  } catch (e) {
    notes.push(
      `Jennifer: ${
        (e as { response?: { status?: number }; message?: string })?.response
          ?.status ??
        (e as Error).message ??
        "failed"
      }`,
    );
  }

  // 3) Zendaya (Yenime DASH) — EMPTY User-Agent + Cinezo referer
  //    (browser UA 403s; see sevenmovies stream.ts). Skipped for
  //    downloads (DASH downloads are unreliable).
  if (!isDownload) {
    try {
      const zendayaReferer = isMovie
        ? `${CINEZO_PLAYER_REFERER}/movie/${parsed.id}`
        : `${CINEZO_PLAYER_REFERER}/tv/${parsed.id}/${parsed.season}/${parsed.episode}`;
      const params = parameterized({
        id: parsed.id,
        mode: "json",
        sources: "zendaya",
        hevc: "1",
      });
      const zendayaUrl = `${ZENDAYA_BASE}/${kind}?${params}`;
      const headers: Record<string, string> = {
        ...providerContext.commonHeaders,
        Referer: zendayaReferer,
        Accept: "application/json, text/plain, */*",
      };
      // Empty UA is required (proxied value would 403).
      headers["User-Agent"] = "";
      const data = await getJsonWith429Retry<ZendayaJson>(
        providerContext,
        zendayaUrl,
        headers,
        signal,
      );
      const mpd = data?.source?.url;
      if (!mpd || !/\.mpd($|[?#])/.test(mpd)) {
        throw new Error("Zendaya returned no MPD");
      }
      streams.push({
        server: "Zendaya",
        link: mpd,
        type: "dash",
        headers: {
          ...providerContext.commonHeaders,
          Referer: zendayaReferer,
          "User-Agent": "",
        },
      });
    } catch (e) {
      notes.push(
        `Zendaya: ${
          (e as { response?: { status?: number }; message?: string })?.response
            ?.status ??
          (e as Error).message ??
          "failed"
        }`,
      );
    }
  }

  if (!streams.length) {
    const what = isMovie
      ? `movie ${parsed.id}`
      : `series ${parsed.id} S${parsed.season}E${parsed.episode}`;
    throw new Error(
      `Atlantic: no streaming source found for ${what} (${notes.join("; ")})`,
    );
  }

  return streams;
};
