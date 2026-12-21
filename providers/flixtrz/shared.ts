// Shared helpers for the FlixTrz provider.
//
// FlixTrz (flixtrz.st) is a Next.js site (verified
// live 2026-12-21) whose own origin proxies TMDB
// keylessly (the client sends an empty api_key= and the
// proxy injects its own):
//   GET https://flixtrz.com/api/tmdb/{path}
//     (discover/trending/search/movie/tv/season...)
// Routes: /movie/{tmdbId}, /tv/{tmdbId} (numeric).
// Catalog/search/meta/episodes all use the proxy
// (daily genres filtered in-code). Own playback is a
// picker of iframe embeds (vidbolt/vidly/vidcore/
// vidrift/videasy/cinezo/...) — streams resolve by
// TMDB id instead (cinepro + Jennifer/Zendaya).
// Stream links are opaque:
// flixtrz:movie:{id} / flixtrz:tv:{id}:{season}:{episode}.
import { ProviderContext } from "../types";

export const PROVIDER_VALUE = "flixtrz";
export const DEFAULT_BASE = "https://flixtrz.com";
export const DEFAULT_API_BASE = "https://flixtrz.com/api/tmdb";
export const DEFAULT_PLAYER_BASE = "https://www.chillflix.pw";
export const DEFAULT_TMDB_BASE = "https://flixtrz.com/api/tmdb";
// Public TMDB api_key (shared bundle key). Used
// only against api.themoviedb.org; a user-supplied tmdbApiKey
// setting overrides it.
const BUNDLED_TMDB_API_KEY = "ea021b3b0775c8531592713ab727f254";
// TMDB api_key shipped in the site bundle
// (verified live 2026-12-21).
const FLIXTRZ_TMDB_KEY = "";

export const TMDB_IMG = "https://image.tmdb.org/t/p";

export type MediaType = "movie" | "tv";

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

export async function getSiteBase(
  providerContext: ProviderContext,
): Promise<string> {
  const override = await kvGetString(providerContext, "siteBaseUrl");
  return (override || DEFAULT_BASE).replace(/\/+$/, "");
}

export async function getTmdbBase(
  providerContext: ProviderContext,
): Promise<string> {
  const override = await kvGetString(providerContext, "tmdbBaseUrl");
  return (override || DEFAULT_TMDB_BASE).replace(/\/+$/, "");
}

export async function getPlayerBase(
  providerContext: ProviderContext,
): Promise<string> {
  const override = await kvGetString(providerContext, "playerBaseUrl");
  return (override || DEFAULT_PLAYER_BASE).replace(/\/+$/, "");
}

// GET a JSON path from TMDB direct (paths like
// "browse" — no leading slash).
export async function apiGet<T>(
  providerContext: ProviderContext,
  signal: AbortSignal | undefined,
  apiPath: string,
  params: Record<string, string> = {},
): Promise<T> {
  const base = await kvGetString(providerContext, "apiBaseUrl");
  const apiBase = (base || DEFAULT_API_BASE).replace(/\/+$/, "");
  const clean = apiPath.replace(/^\/+/, "");
  const finalParams: Record<string, string> = { ...params };
  delete finalParams.api_key;
  const seg = clean.split("/");
  let route = clean;
  const p: Record<string, string> = { ...finalParams };
  delete p.api_key;
  if (seg[0] === "trending" && seg[1]) {
    route = `trending/${seg[1]}`;
  } else if (clean === "movie/popular") {
    route = "discover/movie";
    p.sort_by = p.sort_by || "popularity.desc";
  } else if (clean === "tv/popular") {
    route = "discover/tv";
    p.sort_by = p.sort_by || "popularity.desc";
  } else if (clean === "movie/top_rated") {
    route = "top_rated/movie";
  } else if (clean === "tv/top_rated") {
    route = "top_rated/tv";
  } else if (clean === "movie/now_playing") {
    route = "discover/movie";
    p.sort_by = p.sort_by || "primary_release_date.desc";
  } else if (clean === "search/multi") {
    route = "search";
    p.q = p.query || p.q || "";
    delete p.query;
    delete p.include_adult;
  }
  const query = new URLSearchParams(p).toString();
  const url = `${apiBase}/${route}${query ? `?${query}` : ""}`;
  const { data } = await providerContext.axios.get<T>(url, {
    headers: {
      ...providerContext.commonHeaders,
      Referer: `${DEFAULT_BASE}/`,
      Accept: "application/json",
    },
    signal,
    timeout: 30000,
  });
  return data;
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

// GET a JSON path from TMDB (official API with the bundle key,
// or a user proxy override — pass paths like "discover/movie").
export async function tmdbGet<T>(
  providerContext: ProviderContext,
  signal: AbortSignal | undefined,
  tmdbPath: string,
  params: Record<string, string> = {},
): Promise<T> {
  const base = await getTmdbBase(providerContext);
  const finalParams: Record<string, string> = { ...params };
  if (!("api_key" in finalParams)) {
    const userKey = await kvGetString(providerContext, "tmdbApiKey");
    const key =
      userKey || (base === DEFAULT_TMDB_BASE ? BUNDLED_TMDB_API_KEY : "");
    if (key) finalParams.api_key = key;
  }
  if (!("language" in finalParams) && base === DEFAULT_TMDB_BASE) {
    finalParams.language = "en";
  }
  const query = new URLSearchParams(finalParams).toString();
  const url = `${base}/3/${tmdbPath}${query ? `?${query}` : ""}`;
  const { data } = await providerContext.axios.get<T>(url, {
    headers: {
      ...providerContext.commonHeaders,
      Referer: `${DEFAULT_BASE}/`,
      Accept: "application/json",
    },
    signal,
    timeout: 30000,
  });
  return data;
}

export function decodeHtmlEntities(text: string): string {
  return text
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&")
    .replace(/&#x([0-9a-fA-F]+);/g, (_m, hex) =>
      String.fromCodePoint(parseInt(hex, 16)),
    )
    .replace(/&#(\d+);/g, (_m, dec) =>
      String.fromCodePoint(parseInt(dec, 10)),
    );
}

export function parseDetailLink(
  link: string,
): { id: string; type: MediaType } | null {
  if (!link) return null;
  const m = link.match(/\/(?:watch\/)?(movie|tv)\/(\d+)(?:\/\d+\/\d+)?(?:[?#].*)?$/);
  if (!m) return null;
  return { type: m[1] as MediaType, id: m[2] };
}

export function postLink(
  base: string,
  kind: MediaType,
  id: number,
): string {
  return `${base}/${kind}/${id}`;
}

export function movieStreamLink(id: string): string {
  return `flixtrz:movie:${id}`;
}

export function episodeStreamLink(
  id: string,
  season: number,
  episode: number,
): string {
  return `flixtrz:tv:${id}:${season}:${episode}`;
}

export function parseStreamLink(
  link: string,
): { id: string; season?: number; episode?: number } | null {
  if (!link) return null;
  const m = link.match(/^flixtrz:(movie|tv):(\d+)(?::(\d+):(\d+))?$/);
  if (!m) return null;
  if (m[1] === "movie") {
    return m[4] ? null : { id: m[2] };
  }
  if (!m[3] || !m[4]) return null;
  return {
    id: m[2],
    season: parseInt(m[3], 10),
    episode: parseInt(m[4], 10),
  };
}

export function episodesMenuLink(id: string): string {
  return `flixtrz:menu:${id}`;
}

export function tmdbImage(
  path: string | null | undefined,
  size = "w500",
): string {
  if (!path || typeof path !== "string") return "";
  if (path.startsWith("http://") || path.startsWith("https://")) return path;
  return `${TMDB_IMG}/${size}${path.startsWith("/") ? "" : "/"}${path}`;
}

// Default per-request timeout for backend JSON calls (ms).
export function getStreamTimeout(): number {
  return 20000;
}

// "a=1&b=2" query-string builder (URLSearchParams encodes spaces
// as +; backends accept either, but match the plain form).
export function parameterized(
  obj: Record<string, string | number | boolean>,
): string {
  return Object.entries(obj)
    .map(([k, v]) => `${k}=${v}`)
    .join("&");
}
