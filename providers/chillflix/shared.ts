// Shared helpers for the Chillflix provider.
//
// Chillflix (www.chillflix.lol) is a server-rendered vanilla-JS
// site ("Movy" frontend) backed by same-origin APIs (verified
// live 2026-12-21):
//   GET /api/browse?type=&genre=&sort=&page=   (catalog rows)
//   GET /api/search?q=                          (search)
//   GET /api/movy/tv/{id}/season/{n}            (episodes)
//   GET https://www.chillflix.pw/api/cinepro/sources
//       ?type=&tmdbId=&season=&episode=         (player streams)
// Titles use TMDB ids throughout (/movie/{id}, /tv/{id}).
//
// Catalog/search come from the site API; meta/episodes come
// from TMDB directly with the public bundle api_key (the
// ShuttleTV-shared key; verified live 2026-12-21) — see
// meta.ts/episodes.ts. Playback is resolved by stream.ts
// through the site's cinepro sources API (its own player
// backend on chillflix.pw), which returns ready proxied HLS
// urls — no fallback backends needed.
//
// Post links use the site's routes /movie/{tmdbId} and
// /tv/{tmdbId}; meta.ts parses the ID/type back out. Stream
// links are opaque: chillflix:movie:{id} /
// chillflix:tv:{id}:{season}:{episode}.
import { ProviderContext } from "../types";

export const PROVIDER_VALUE = "chillflix";
export const DEFAULT_BASE = "https://www.chillflix.lol";
export const DEFAULT_API_BASE = "https://www.chillflix.lol/api";
export const DEFAULT_PLAYER_BASE = "https://www.chillflix.pw";
export const DEFAULT_TMDB_BASE = "https://api.themoviedb.org";
// Public TMDB api_key (shared bundle key). Used
// only against api.themoviedb.org; a user-supplied tmdbApiKey
// setting overrides it.
const BUNDLED_TMDB_API_KEY = "ea021b3b0775c8531592713ab727f254";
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

// GET a JSON path from the Chillflix site API (paths like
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
  const query = new URLSearchParams(params).toString();
  const url = `${apiBase}/${clean}${query ? `?${query}` : ""}`;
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
  return `chillflix:movie:${id}`;
}

export function episodeStreamLink(
  id: string,
  season: number,
  episode: number,
): string {
  return `chillflix:tv:${id}:${season}:${episode}`;
}

export function parseStreamLink(
  link: string,
): { id: string; season?: number; episode?: number } | null {
  if (!link) return null;
  const m = link.match(/^chillflix:(movie|tv):(\d+)(?::(\d+):(\d+))?$/);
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
  return `chillflix:menu:${id}`;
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
