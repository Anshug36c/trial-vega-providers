// Shared helpers for the BingeBang provider.
//
// BingeBang (bingebang.sx; mirror bingebang.club) serves its
// catalog from a same-origin JSON API (verified live
// 2026-12-21):
//   GET /api/list/trending_movie_week?limit=48
//   GET /api/list/{movie_popular|movie_top_rated|
//        movie_now_playing|trending_tv_week|tv_popular|
//        tv_top_rated|tv_on_the_air}?limit=48
//   GET /api/discover/{movie|tv}?genres=&sort=&page=
//   GET /api/movie/{id} | /api/tv/{id} | /api/tv/{id}/season/{n}
//   GET /api/search/multi?query=   (needs X-BB-Search token)
// The API rejects non-browser header sets (403), so requests
// carry a full Chrome header block. Titles use INTERNAL ids
// (not TMDB ids); detail payloads carry no imdb/tmdb ids.
//
// Playback: the site's play pages (/movie/play/...,
// /tv/play/...) sit behind a Cloudflare interactive challenge
// and its /api/player/sources + /api/download/links flows are
// ticket+Turnstile gated, so stream.ts resolves the title to
// a TMDB id (title+year search, see resolveTmdbId) and uses
// the public Cinezo-family backends (Jennifer/PunkFlix +
// Zendaya/Yenime) like the 7Movies/Catflix providers.
//
// Post links use the site's watch slugs with the internal id
// appended: /movie/watch/{slug}?bbid={id}; meta.ts parses it
// back out. Stream links are opaque:
//   bingebang:movie:{tmdbId} | bingebang:movie:t:{title}:{year}
//   bingebang:tv:{tmdbId}:{s}:{e} | bingebang:tv:t:{title}:{year}:{s}:{e}
import { ProviderContext } from "../types";

export const PROVIDER_VALUE = "bingebang";
export const DEFAULT_BASE = "https://bingebang.sx";
export const DEFAULT_API_BASE = "https://bingebang.sx/api";
export const TMDB_IMG = "https://image.tmdb.org/t/p";
const TMDB_BASE = "https://api.themoviedb.org/3";
// Public TMDB api_key (published in the 111Flix bundle; verified
// live 2026-12-21) used ONLY for TMDB id resolution against
// api.themoviedb.org. A user-supplied tmdbApiKey setting
// overrides it.
const BUNDLED_TMDB_API_KEY = "a46c50a0ccb1bafe2b15665df7fad7e1";

export type MediaType = "movie" | "tv";

// The BingeBang API 403s requests lacking a full browser
// header set (verified live 2026-12-21).
export const BROWSER_HEADERS: Record<string, string> = {
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  Accept: "application/json, text/plain, */*",
  "Accept-Language": "en-US,en;q=0.9",
  Origin: DEFAULT_BASE,
  "sec-ch-ua":
    '"Chromium";v="131", "Google Chrome";v="131", "Not_A Brand";v="24"',
  "sec-ch-ua-mobile": "?0",
  "sec-ch-ua-platform": '"Windows"',
  "Sec-Fetch-Dest": "empty",
  "Sec-Fetch-Mode": "cors",
  "Sec-Fetch-Site": "same-origin",
};

export async function kvGetString(
  providerContext: ProviderContext,
  key: string,
): Promise<string> {
  try {
    const v = await providerContext.kvStore?.get<string>(key);
    return typeof v === "string" ? v.trim() : "";
  } catch {
    return "";
  }
}

// Site base used for post/web links.
export async function getSiteBase(
  providerContext: ProviderContext,
): Promise<string> {
  const override = await kvGetString(providerContext, "siteBaseUrl");
  return (override || DEFAULT_BASE).replace(/\/+$/, "");
}

// Backend API base (catalog/meta/episodes).
export async function getApiBase(
  providerContext: ProviderContext,
): Promise<string> {
  const override = await kvGetString(providerContext, "apiBaseUrl");
  return (override || DEFAULT_API_BASE).replace(/\/+$/, "");
}

export async function getBoolSetting(
  providerContext: ProviderContext,
  key: string,
  fallback: boolean,
): Promise<boolean> {
  try {
    const v = await providerContext.kvStore?.get<boolean>(key);
    return typeof v === "boolean" ? v : fallback;
  } catch {
    return fallback;
  }
}

function responseStatus(e: unknown): number | undefined {
  return (e as { response?: { status?: number } })?.response?.status;
}

// Search requires an `X-BB-Search` token taken from the
// <meta name="bb-st"> tag of a rendered page (the web client
// refetches /help on a 403 and retries). Cached per process.
let cachedSearchToken = "";
async function fetchSearchToken(
  providerContext: ProviderContext,
  signal: AbortSignal | undefined,
  forceRefresh = false,
): Promise<string> {
  if (cachedSearchToken && !forceRefresh) return cachedSearchToken;
  const siteBase = await getSiteBase(providerContext);
  const urls = [
    `${siteBase}/help?st=${Date.now()}`,
    `${siteBase}/`,
  ];
  for (const url of urls) {
    try {
      const { data } = await providerContext.axios.get<string>(url, {
        headers: {
          ...BROWSER_HEADERS,
          Accept:
            "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
          Referer: `${DEFAULT_BASE}/`,
        },
        responseType: "text",
        signal,
        timeout: 30000,
      });
      const text = typeof data === "string" ? data : String(data ?? "");
      const m = text.match(/<meta name="bb-st" content="([^"]+)"/);
      if (m && m[1]) {
        cachedSearchToken = m[1];
        return cachedSearchToken;
      }
    } catch {
      // try the next URL
    }
  }
  return cachedSearchToken;
}

// GET a JSON path from the BingeBang API (paths like
// "list/movie_popular" — no leading slash). With
// opts.search, attaches the X-BB-Search token and refreshes
// it once on a 403.
export async function apiGet<T>(
  providerContext: ProviderContext,
  signal: AbortSignal | undefined,
  apiPath: string,
  params: Record<string, string> = {},
  opts?: { search?: boolean },
): Promise<T> {
  const base = await getApiBase(providerContext);
  const clean = apiPath.replace(/^\/+/, "");
  const query = new URLSearchParams(params).toString();
  const url = `${base}/${clean}${query ? `?${query}` : ""}`;
  const headers: Record<string, string> = {
    ...BROWSER_HEADERS,
    Referer: `${DEFAULT_BASE}/`,
  };
  if (opts?.search) {
    headers["X-BB-Search"] = await fetchSearchToken(
      providerContext,
      signal,
    );
  }
  try {
    const { data } = await providerContext.axios.get<T>(url, {
      headers,
      signal,
      timeout: 30000,
    });
    return data;
  } catch (e) {
    if (opts?.search && responseStatus(e) === 403) {
      const token = await fetchSearchToken(providerContext, signal, true);
      if (token) {
        headers["X-BB-Search"] = token;
        const { data } = await providerContext.axios.get<T>(url, {
          headers,
          signal,
          timeout: 30000,
        });
        return data;
      }
    }
    throw e;
  }
}

// --- TMDB id resolution (for fallback streams + meta ids) ---

interface TmdbSearchItem {
  id?: number;
  title?: string;
  name?: string;
  original_title?: string;
  original_name?: string;
  release_date?: string;
  first_air_date?: string;
}

const tmdbResolveCache = new Map<
  string,
  { tmdbId: string; imdbId: string } | null
>();

function normTitle(s?: string): string {
  return (s || "").trim().toLowerCase();
}

// Resolve a BingeBang title (internal ids are not TMDB ids) to
// its TMDB id + IMDb id via a title+year TMDB search. Best
// effort: returns null when no confident match is found.
export async function resolveTmdbId(
  providerContext: ProviderContext,
  signal: AbortSignal | undefined,
  type: MediaType,
  title: string,
  year: string,
): Promise<{ tmdbId: string; imdbId: string } | null> {
  const cleanTitle = (title || "").trim();
  if (!cleanTitle) return null;
  const cacheKey = `${type}:${cleanTitle.toLowerCase()}:${year || ""}`;
  if (tmdbResolveCache.has(cacheKey)) return tmdbResolveCache.get(cacheKey) ?? null;

  const result = await (async (): Promise<{
    tmdbId: string;
    imdbId: string;
  } | null> => {
    try {
      const userKey = await kvGetString(providerContext, "tmdbApiKey");
      const key = userKey || BUNDLED_TMDB_API_KEY;
      const params: Record<string, string> = {
        query: cleanTitle,
        page: "1",
        include_adult: "false",
        api_key: key,
      };
      if (/^\d{4}$/.test(year)) {
        if (type === "movie") params.year = year;
        else params.first_air_date_year = year;
      }
      const searchUrl = `${TMDB_BASE}/search/${type}?${new URLSearchParams(params).toString()}`;
      const { data } = await providerContext.axios.get<{
        results?: TmdbSearchItem[];
      }>(searchUrl, {
        headers: {
          ...providerContext.commonHeaders,
          Referer: `${DEFAULT_BASE}/`,
          Accept: "application/json",
        },
        signal,
        timeout: 30000,
      });
      const items = Array.isArray(data?.results) ? data.results : [];
      let best: TmdbSearchItem | null = null;
      let bestScore = -1;
      for (const item of items) {
        if (!item || typeof item.id !== "number") continue;
        const names = [
          normTitle(item.title || item.name),
          normTitle(item.original_title || item.original_name),
        ];
        const exact = names.includes(normTitle(cleanTitle));
        const dateStr = item.release_date || item.first_air_date || "";
        const yearMatch = /^\d{4}$/.test(year) && dateStr.startsWith(year);
        let score = 0;
        if (exact) score += 100;
        if (yearMatch) score += 10;
        if (score > bestScore) {
          bestScore = score;
          best = item;
        }
      }
      if (!best || bestScore < 10) return null;
      const tmdbId = String(best.id);
      let imdbId = "";
      try {
        const detailParams: Record<string, string> = { api_key: key };
        if (type === "tv") detailParams.append_to_response = "external_ids";
        const detailUrl = `${TMDB_BASE}/${type}/${tmdbId}?${new URLSearchParams(detailParams).toString()}`;
        const { data: detail } = await providerContext.axios.get<{
          imdb_id?: string;
          external_ids?: { imdb_id?: string };
        }>(detailUrl, {
          headers: {
            ...providerContext.commonHeaders,
            Referer: `${DEFAULT_BASE}/`,
            Accept: "application/json",
          },
          signal,
          timeout: 30000,
        });
        imdbId =
          (typeof detail?.imdb_id === "string" && detail.imdb_id) ||
          detail?.external_ids?.imdb_id ||
          "";
      } catch {
        imdbId = "";
      }
      return { tmdbId, imdbId };
    } catch {
      return null;
    }
  })();

  tmdbResolveCache.set(cacheKey, result);
  return result;
}

// --- Links ---

export function parseDetailLink(
  link: string,
): { id: string; type: MediaType } | null {
  if (!link) return null;
  const withId = link.match(/\/(movie|tv)\/watch\/[^?#]*[?&]bbid=(\d+)/);
  if (withId) return { type: withId[1] as MediaType, id: withId[2] };
  const m = link.match(/\/(movie|tv)\/(\d+)\/?(?:[?#].*)?$/);
  if (!m) return null;
  return { type: m[1] as MediaType, id: m[2] };
}

export function postLink(
  base: string,
  kind: MediaType,
  id: number,
  slugUrl?: string | null,
): string {
  if (slugUrl && slugUrl.startsWith("/")) {
    const sep = slugUrl.includes("?") ? "&" : "?";
    return `${base}${slugUrl}${sep}bbid=${id}`;
  }
  return `${base}/${kind}/${id}`;
}

export function movieStreamLink(tmdbId: string): string {
  return `bingebang:movie:${tmdbId}`;
}

export function episodeStreamLink(
  tmdbId: string,
  season: number,
  episode: number,
): string {
  return `bingebang:tv:${tmdbId}:${season}:${episode}`;
}

export function movieQueryLink(title: string, year: string): string {
  return `bingebang:movie:t:${encodeURIComponent(title)}:${year || ""}`;
}

export function episodeQueryLink(
  title: string,
  year: string,
  season: number,
  episode: number,
): string {
  return `bingebang:tv:t:${encodeURIComponent(title)}:${year || ""}:${season}:${episode}`;
}

export interface BingeStreamTarget {
  type: MediaType;
  tmdbId?: string;
  title?: string;
  year?: string;
  season?: number;
  episode?: number;
}

export function parseBingeStreamLink(link: string): BingeStreamTarget | null {
  if (!link) return null;
  const num = link.match(/^bingebang:(movie|tv):(\d+)(?::(\d+):(\d+))?$/);
  if (num) {
    if (num[1] === "movie") {
      return num[4] ? null : { type: "movie", tmdbId: num[2] };
    }
    if (!num[3] || !num[4]) return null;
    return {
      type: "tv",
      tmdbId: num[2],
      season: parseInt(num[3], 10),
      episode: parseInt(num[4], 10),
    };
  }
  const parts = link.split(":");
  if (parts[0] === "bingebang" && parts[2] === "t" && parts.length >= 5) {
    const type = parts[1] as MediaType;
    if (type !== "movie" && type !== "tv") return null;
    let title = "";
    try {
      title = decodeURIComponent(parts[3] || "");
    } catch {
      title = parts[3] || "";
    }
    const year = parts[4] || "";
    if (type === "movie") {
      if (parts.length !== 5) return null;
      return { type, title, year };
    }
    if (parts.length !== 7) return null;
    const season = parseInt(parts[5], 10);
    const episode = parseInt(parts[6], 10);
    if (!Number.isFinite(season) || !Number.isFinite(episode)) return null;
    return { type, title, year, season, episode };
  }
  return null;
}

export function episodesMenuLink(id: string): string {
  return `bingebang:menu:${id}`;
}

export function tmdbImage(
  path: string | null | undefined,
  size = "w500",
): string {
  if (!path || typeof path !== "string") return "";
  if (path.startsWith("http://") || path.startsWith("https://")) return path;
  return `${TMDB_IMG}/${size}${path.startsWith("/") ? "" : "/"}${path}`;
}
