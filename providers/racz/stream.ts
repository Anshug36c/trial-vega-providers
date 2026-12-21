import { ProviderContext, Stream, TextTracks } from "../types";
import {
  BROWSER_HEADERS,
  DEFAULT_BASE,
  MediaType,
  getBoolSetting,
  getStreamApiBase,
  parseStreamLink,
  tmdbGet,
} from "./shared";

// Racz stream resolution (reverse-engineered from the site's player
// bundle, module 8311; verified live 2026-12-21).
//
// For each "city" server the site calls:
//   GET https://api.wecollege.net/seed?mediaId={tmdbId}
//     -> { seed: "<counter>.<token>", ttlMs: 30000 }
//   GET https://api.wecollege.net/{city}/sources?title=...&mediaType=...
//       &year=...&tmdbId=...&imdbId=...&seasonId=...&episodeId=...
//       &totalSeasons=...&seed={seed}
//     -> base64url text (encrypted JSON)
// The payload decrypts (see below) to
//   { sources: [{quality, url}], subtitles: [{lang, language, url}] }
// Both endpoints require a full browser header set (403 otherwise).
//
// Decryption (faithful port of the bundle's decrypt routine):
//   - bytes = base64url_decode(payload)
//   - state init: FNV-1a(seed) folded with mediaId, 8-slot scatter
//   - keystream: 61-slot integer state machine (see genWord)
//   - plain = bytes XOR keystream; first 4 bytes must be "mvm1"
//     ([109,118,109,49]) and are stripped; rest is UTF-8 JSON.
//
// Servers (frontend list, verified live): Miami/Boise (multi-quality
// incl. 2160p + VTT subs), Seattle, Phoenix, Nashville, Chicago,
// Portland, Reno, Oakland, Austin (English filter), Vegas, Munich
// (German, language=german param), Berlin (German; title lookup on
// kinoger — fails for some titles), Paris (French), Delhi (Hindi
// filter), Cancun (Spanish). Atlanta (404 route) and Dallas (500
// gate) are dead upstream and are not probed.
//
// Links handled here are opaque strings built by meta/episodes:
//   racz:movie:{tmdbId}
//   racz:tv:{tmdbId}:{season}:{episode}

interface TmdbDetailLite {
  title?: string;
  name?: string;
  imdb_id?: string;
  external_ids?: { imdb_id?: string };
  release_date?: string;
  first_air_date?: string;
  seasons?: { season_number?: number }[];
}

interface RaczSource {
  quality?: string;
  url?: string;
}

interface RaczSubtitle {
  lang?: string;
  language?: string;
  url?: string;
}

interface RaczSourcesResponse {
  sources?: RaczSource[];
  subtitles?: RaczSubtitle[];
}

interface CityServer {
  slug: string;
  name: string;
  language?: string;
  keepQuality?: string;
}

// --- decryption -----------------------------------------------------

function base64UrlToBytes(input: string): number[] {
  const alphabet =
    "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  const clean = input.replace(/-/g, "+").replace(/_/g, "/");
  const bytes: number[] = [];
  let acc = 0;
  let accBits = 0;
  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    if (ch === "=") break;
    const v = alphabet.indexOf(ch);
    if (v < 0) continue;
    acc = (acc << 6) | v;
    accBits += 6;
    if (accBits >= 8) {
      accBits -= 8;
      bytes.push((acc >> accBits) & 255);
    }
  }
  return bytes;
}

function utf8Decode(bytes: number[]): string {
  let out = "";
  let i = 0;
  while (i < bytes.length) {
    const b0 = bytes[i++];
    if (b0 < 0x80) {
      out += String.fromCharCode(b0);
    } else if (b0 >= 0xc0 && b0 < 0xe0 && i < bytes.length) {
      const b1 = bytes[i++];
      out += String.fromCharCode(((b0 & 0x1f) << 6) | (b1 & 0x3f));
    } else if (b0 >= 0xe0 && b0 < 0xf0 && i + 1 < bytes.length) {
      const b1 = bytes[i++];
      const b2 = bytes[i++];
      out += String.fromCharCode(
        ((b0 & 0x0f) << 12) | ((b1 & 0x3f) << 6) | (b2 & 0x3f),
      );
    } else if (b0 >= 0xf0 && i + 2 < bytes.length) {
      const b1 = bytes[i++];
      const b2 = bytes[i++];
      const b3 = bytes[i++];
      let cp =
        ((b0 & 0x07) << 18) | ((b1 & 0x3f) << 12) | ((b2 & 0x3f) << 6) | (b3 & 0x3f);
      cp -= 0x10000;
      out += String.fromCharCode(0xd800 + (cp >> 10), 0xdc00 + (cp & 0x3ff));
    } else {
      out += "�";
    }
  }
  return out;
}

// Integer hash scramble from the bundle (function `o`).
function scramble(e0: number): number {
  let e = e0 >>> 0;
  e ^= e >>> 16;
  e = Math.imul(e, 0x85ebca6b) >>> 0;
  e ^= e >>> 13;
  e = Math.imul(e, 0xc2b2ae35) >>> 0;
  e ^= e >>> 16;
  return e >>> 0;
}

function rotl(e0: number, a0: number): number {
  const e = e0 >>> 0;
  const a = a0 & 31;
  return a === 0 ? e >>> 0 : ((e << a) | (e >>> (32 - a))) >>> 0;
}

interface CryptoState {
  slots: number[];
  acc: number;
}

function initCryptoState(seed: string, mediaId: string): CryptoState {
  // FNV-1a over the seed string, then scrambled.
  let fnv = 0x811c9dc5;
  for (let t = 0; t < seed.length; t++) {
    fnv = Math.imul(fnv ^ seed.charCodeAt(t), 0x1000193) >>> 0;
  }
  const slots: number[] = new Array(61).fill(0);
  const present: boolean[] = new Array(61).fill(false);
  let n = scramble(scramble(fnv) ^ scramble((Number(mediaId) >>> 0) ^ 0x9e3779b9)) >>> 0;
  for (let e = 0; e < 8; e++) {
    const a = n % 61;
    n = rotl((n + 0x9e3779b9) >>> 0, 7 + (7 & e));
    slots[a] = (n ^ scramble(n)) >>> 0;
    present[a] = true;
    n = scramble((n + (a >>> 0)) >>> 0);
  }
  // Track presence separately so genWord's `in` checks match the
  // bundle (slots start undefined there; a stored 0 must still count
  // as present — we encode that via `present` on the state object).
  (slots as unknown as { __present?: boolean[] }).__present = present;
  return { slots, acc: scramble((0xa5a5a5a5 ^ n) >>> 0) };
}

function genWord(state: CryptoState, idx: number): number {
  const slots = state.slots;
  const present =
    (slots as unknown as { __present?: boolean[] }).__present ?? [];
  let acc = state.acc >>> 0;
  const d = acc % 61;
  const i = present[d] ? -1 : 0;
  const r = present[d] ? slots[d] >>> 0 : 0;
  const c = Math.imul(0x9e3779b9, idx + 1) >>> 0;
  const sv = (r ^ c) >>> 0;
  let b = (((acc ^ sv) >>> 0) | ((acc & sv & i) >>> 0)) >>> 0;
  b =
    (rotl((b + acc) >>> 0, 31 & d) ^ rotl(acc, 31 & Math.imul(d, 7))) >>>
    0;
  acc = scramble((b + 0x9e3779b9) >>> 0);
  slots[d] = acc >>> 0;
  present[d] = true;
  state.acc = acc;
  return acc >>> 0;
}

function decryptPayload(payload: string, seed: string, mediaId: string): string {
  const data = base64UrlToBytes(payload.trim());
  const state = initCryptoState(seed, mediaId);
  const out = new Array<number>(data.length);
  let counter = 0;
  for (let e = 0; e < data.length; ) {
    const a = genWord(state, counter++);
    out[e] = data[e] ^ (a & 255);
    e++;
    if (e < data.length) {
      out[e] = data[e] ^ ((a >>> 8) & 255);
      e++;
    }
    if (e < data.length) {
      out[e] = data[e] ^ ((a >>> 16) & 255);
      e++;
    }
    if (e < data.length) {
      out[e] = data[e] ^ ((a >>> 24) & 255);
      e++;
    }
  }
  const magic = [109, 118, 109, 49];
  for (let e = 0; e < 4; e++) {
    if (out[e] !== magic[e]) {
      throw new Error("decrypt failed: bad magic (bad seed or tampered payload)");
    }
  }
  return utf8Decode(out.slice(4));
}

// --- stream API -----------------------------------------------------

const seedCache = new Map<string, { seed: string; expiresAt: number }>();

async function getSeed(
  providerContext: ProviderContext,
  streamApi: string,
  signal: AbortSignal | undefined,
  mediaId: string,
  referer: string,
): Promise<string> {
  const cached = seedCache.get(mediaId);
  if (cached && cached.expiresAt - 5000 > Date.now()) return cached.seed;
  const { data } = await providerContext.axios.get<{ seed?: string; ttlMs?: number }>(
    `${streamApi}/seed`,
    {
      params: { mediaId },
      headers: { ...BROWSER_HEADERS, Referer: referer },
      signal,
      timeout: 20000,
    },
  );
  const seed = typeof data?.seed === "string" ? data.seed : "";
  if (!seed) throw new Error("no seed in response");
  const ttl = typeof data?.ttlMs === "number" && data.ttlMs > 0 ? data.ttlMs : 30000;
  seedCache.set(mediaId, { seed, expiresAt: Date.now() + ttl });
  return seed;
}

async function fetchCitySources(
  providerContext: ProviderContext,
  streamApi: string,
  signal: AbortSignal | undefined,
  city: CityServer,
  params: Record<string, string | number>,
  mediaId: string,
  referer: string,
): Promise<RaczSourcesResponse> {
  const doFetch = async (seed: string): Promise<RaczSourcesResponse> => {
    const { data } = await providerContext.axios.get<string>(
      `${streamApi}/${city.slug}/sources`,
      {
        params: { ...params, seed },
        headers: { ...BROWSER_HEADERS, Referer: referer },
        signal,
        timeout: 40000,
        responseType: "text",
      },
    );
    return JSON.parse(
      decryptPayload(String(data), seed, mediaId),
    ) as RaczSourcesResponse;
  };
  let seed = await getSeed(providerContext, streamApi, signal, mediaId, referer);
  try {
    return await doFetch(seed);
  } catch (err) {
    // Mirror the site: on 401 (seed invalid) drop the cached seed,
    // refresh once and retry.
    const status = (err as { response?: { status?: number }; status?: number })
      ?.response?.status ?? (err as { status?: number })?.status;
    if (status === 401) {
      seedCache.delete(mediaId);
      seed = await getSeed(providerContext, streamApi, signal, mediaId, referer);
      return await doFetch(seed);
    }
    throw err;
  }
}

// --- mapping helpers ------------------------------------------------

function mediaTypeOf(url: string): string {
  const path = url.split("?")[0].split("#")[0].toLowerCase();
  if (path.endsWith(".m3u8")) return "hls";
  if (path.endsWith(".mpd")) return "dash";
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

function toSubtitles(list: RaczSubtitle[] | undefined): TextTracks {
  if (!Array.isArray(list)) return [];
  const tracks: TextTracks = [];
  const seen = new Set<string>();
  for (const sub of list) {
    const url = typeof sub?.url === "string" ? sub.url : "";
    if (!url || seen.has(url)) continue;
    const path = url.split("?")[0].split("#")[0].toLowerCase();
    let type: TextTracks[number]["type"] | null = null;
    if (path.endsWith(".vtt")) type = "text/vtt";
    else if (path.endsWith(".srt")) type = "application/x-subrip";
    else if (path.endsWith(".xml") || path.endsWith(".ttml")) type = "application/ttml+xml";
    if (!type) continue;
    seen.add(url);
    const label = (sub.language || sub.lang || "Unknown").trim();
    tracks.push({
      title: label,
      language: label,
      type,
      uri: url,
    });
    if (tracks.length >= 40) break;
  }
  return tracks;
}

// --- main -----------------------------------------------------------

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
    throw new Error(`Racz: unrecognized media link "${link}"`);
  }
  const mediaType: MediaType =
    typeof parsed.season === "number" ? "tv" : "movie";
  const isTv = mediaType === "tv";
  const id = parsed.id;

  const streamApi = await getStreamApiBase(providerContext);
  const includeSubtitles = await getBoolSetting(
    providerContext,
    "includeSubtitles",
    true,
  );
  const enableExtra = await getBoolSetting(
    providerContext,
    "enableExtraServers",
    false,
  );
  const enableForeign = await getBoolSetting(
    providerContext,
    "enableForeignServers",
    false,
  );

  // Title/year/imdb/totalSeasons for the sources query — same TMDB
  // proxy the rest of the provider uses.
  const detail = await tmdbGet<TmdbDetailLite>(
    providerContext,
    signal,
    `${mediaType}/${id}`,
    isTv ? { append_to_response: "external_ids" } : {},
  );
  const title = (detail?.title || detail?.name || "").trim();
  if (!title) {
    throw new Error(`Racz: could not read title for ${mediaType}/${id}`);
  }
  const dateStr = detail?.release_date || detail?.first_air_date || "";
  const yearMatch = dateStr.match(/\d{4}/);
  const year = yearMatch ? parseInt(yearMatch[0], 10) : undefined;
  const imdbId =
    (typeof detail?.imdb_id === "string" && detail.imdb_id) ||
    detail?.external_ids?.imdb_id ||
    "";
  const totalSeasons = isTv
    ? (Array.isArray(detail?.seasons) ? detail.seasons : []).filter(
        (s) => typeof s?.season_number === "number" && s.season_number > 0,
      ).length
    : undefined;

  const params: Record<string, string | number> = {
    // The site sends encodeURIComponent(title) and lets the HTTP
    // client encode again; replicate exactly (verified live).
    title: encodeURIComponent(title),
    mediaType,
    tmdbId: Number(id),
  };
  if (year !== undefined) params.year = year;
  if (imdbId) params.imdbId = imdbId;
  if (isTv) {
    params.seasonId = parsed.season;
    params.episodeId = parsed.episode;
    if (totalSeasons && totalSeasons > 0) params.totalSeasons = totalSeasons;
  }

  // Tier 1: best quality/subtitles. Tier 2: backup US servers with
  // different catalogs — probed when the user enables them OR
  // automatically as a fallback when tier 1 returns nothing.
  // Tier 3: foreign-language servers (opt-in only).
  const tier1: CityServer[] = [
    { slug: "miami", name: "Miami" },
    { slug: "boise", name: "Boise" },
    { slug: "seattle", name: "Seattle" },
  ];
  const tier2: CityServer[] = [
    { slug: "phoenix", name: "Phoenix" },
    { slug: "nashville", name: "Nashville" },
    { slug: "chicago", name: "Chicago" },
    { slug: "portland", name: "Portland" },
    { slug: "reno", name: "Reno" },
    { slug: "oakland", name: "Oakland" },
    { slug: "austin", name: "Austin (English)", keepQuality: "English" },
    { slug: "vegas", name: "Vegas" },
  ];
  const tier3: CityServer[] = [
    { slug: "munich", name: "Munich (German)", language: "german" },
    { slug: "berlin", name: "Berlin (German)", language: "german" },
    { slug: "paris", name: "Paris (French)" },
    { slug: "delhi", name: "Delhi (Hindi)", keepQuality: "Hindi" },
    { slug: "cancun", name: "Cancun (Spanish)" },
  ];

  const pageUrl = `${DEFAULT_BASE}/${mediaType}/${id}`;
  const playbackHeaders = {
    Referer: `${pageUrl}`,
    "User-Agent": BROWSER_HEADERS["User-Agent"],
  };

  const streams: Stream[] = [];
  const errors: string[] = [];

  const probeServer = async (city: CityServer): Promise<void> => {
    try {
      const cityParams = city.language
        ? { ...params, language: city.language }
        : params;
      const res = await fetchCitySources(
        providerContext,
        streamApi,
        signal,
        city,
        cityParams,
        id,
        pageUrl,
      );
      const subs = includeSubtitles ? toSubtitles(res.subtitles) : [];
      const sources = Array.isArray(res.sources) ? res.sources : [];
      let added = 0;
      for (const src of sources) {
        const url = typeof src?.url === "string" ? src.url : "";
        if (!url || !looksLikeMedia(url)) continue;
        if (city.keepQuality && src.quality !== city.keepQuality) continue;
        const streamType = mediaTypeOf(url);
        if (isDownload && streamType === "dash") continue;
        const quality = city.keepQuality
          ? undefined
          : normalizeQuality(src.quality);
        streams.push({
          server: city.name,
          link: url,
          type: streamType,
          ...(quality ? { quality } : {}),
          ...(subs.length ? { subtitles: subs } : {}),
          headers: playbackHeaders,
        });
        added++;
      }
      if (added === 0) errors.push(`${city.name}: no playable sources`);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : String(err);
      // Axios errors carry the HTTP status in the message; keep it short.
      errors.push(`${city.name}: ${msg.slice(0, 140)}`);
    }
  };

  for (const city of tier1) await probeServer(city);
  if (enableExtra || streams.length === 0) {
    for (const city of tier2) await probeServer(city);
  }
  if (enableForeign) {
    for (const city of tier3) await probeServer(city);
  }

  if (streams.length === 0) {
    const where = isTv
      ? `series ${id} S${parsed.season}E${parsed.episode}`
      : `movie ${id}`;
    throw new Error(
      `Racz: no streaming source found for ${where} (${errors.join("; ")})`,
    );
  }
  return streams;
};
