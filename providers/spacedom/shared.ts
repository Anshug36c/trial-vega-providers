// Shared helpers for the Spacedom provider.
//
// Spacedom (spacedom.live) is a Vite/React SPA backed by its
// own API at https://api.spacedom.fun/api (verified live
// 2026-12-21), which returns standard TMDB-shaped payloads:
//
//   GET /movies/trending|popular|top_rated|now_playing|upcoming
//   GET /movies/{id} | /movies/genre/{genreId}
//   GET /tv/trending|popular|top_rated|on_the_air|airing_today
//   GET /tv/{id} | /tv/{id}/season/{n} | /tv/genre/{genreId}
//   GET /search/multi?query=...
//
// Playback is resolved by stream.ts through the site's own
// /direct/{server}/{type}/{id} API (Swift/Finch/Condor/...).
//
// Post links use the site's routes /movie/{tmdbId} and
// /tv/{tmdbId} (watch URLs /watch/{type}/{id}/... also parse);
// meta.ts parses the ID/type back out. Stream links are
// opaque: spacedom:movie:{id} /
// spacedom:tv:{id}:{season}:{episode}.
import { ProviderContext } from "../types";

export const PROVIDER_VALUE = "spacedom";
export const DEFAULT_BASE = "https://spacedom.live";
export const DEFAULT_API_BASE = "https://api.spacedom.fun/api";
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

// Site base used for post/web links.
export async function getSiteBase(
  providerContext: ProviderContext,
): Promise<string> {
  const override = await kvGetString(providerContext, "siteBaseUrl");
  return (override || DEFAULT_BASE).replace(/\/+$/, "");
}

// Backend API base (catalog/meta/episodes/streams).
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

// GET a JSON path from the Spacedom API (paths like
// "movies/trending" — no leading slash).
export async function apiGet<T>(
  providerContext: ProviderContext,
  signal: AbortSignal | undefined,
  apiPath: string,
  params: Record<string, string> = {},
): Promise<T> {
  const base = await getApiBase(providerContext);
  const clean = apiPath.replace(/^\/+/, "");
  const query = new URLSearchParams(params).toString();
  const url = `${base}/${clean}${query ? `?${query}` : ""}`;
  const { data } = await providerContext.axios.get<T>(url, {
    headers: {
      ...providerContext.commonHeaders,
      Origin: DEFAULT_BASE,
      Referer: `${DEFAULT_BASE}/`,
      Accept: "application/json",
    },
    signal,
    timeout: 30000,
  });
  return data;
}

export function parseDetailLink(
  link: string,
): { id: string; type: MediaType } | null {
  if (!link) return null;
  const m = link.match(/\/(movie|tv)\/(\d+)(?:\/\d+\/\d+)?\/?(?:[?#].*)?$/);
  if (!m) return null;
  return { type: m[1] as MediaType, id: m[2] };
}

export function postLink(
  base: string,
  kind: MediaType,
  id: number,
): string {
  return kind === "tv" ? `${base}/tv/${id}` : `${base}/movie/${id}`;
}

export function movieStreamLink(id: string): string {
  return `spacedom:movie:${id}`;
}

export function episodeStreamLink(
  id: string,
  season: number,
  episode: number,
): string {
  return `spacedom:tv:${id}:${season}:${episode}`;
}

export function parseStreamLink(
  link: string,
): { id: string; season?: number; episode?: number } | null {
  if (!link) return null;
  const m = link.match(/^spacedom:(movie|tv):(\d+)(?::(\d+):(\d+))?$/);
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
  return `spacedom:menu:${id}`;
}

export function tmdbImage(
  path: string | null | undefined,
  size = "w500",
): string {
  if (!path || typeof path !== "string") return "";
  if (path.startsWith("http://") || path.startsWith("https://")) return path;
  return `${TMDB_IMG}/${size}${path.startsWith("/") ? "" : "/"}${path}`;
}

// "a=1&b=2" query-string builder.
export function parameterized(
  obj: Record<string, string | number | boolean>,
): string {
  return Object.entries(obj)
    .map(([k, v]) => `${k}=${v}`)
    .join("&");
}
