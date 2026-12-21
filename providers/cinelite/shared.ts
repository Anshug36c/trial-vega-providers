// Shared helpers for the CineLite provider.
//
// CineLite (cinelite.st) is a Vite/React SPA. Its catalog data
// comes from TMDB directly with the public api_key hardcoded
// in its bundle (verified live 2026-12-21):
//   GET https://api.themoviedb.org/3/{path}?api_key=...&language=en
//
// Playback is resolved by stream.ts. The site embeds its own
// player (embed.cinelite.st/movie|tv/... iframe, backend
// gated by a Cloudflare Turnstile clearance token), which is
// not a direct media URL, so stream.ts resolves the same
// title through the public Cinezo-family backends
// (Jennifer/PunkFlix + Zendaya/Yenime) by TMDB id — the
// verified approach used by the 7Movies/Catflix providers.
//
// Post links use the site's watch routes /watch/movie/{id}
// and /watch/tv/{id}/1/1; meta.ts parses the ID/type back
// out. Stream links are opaque: cinelite:movie:{id} /
// cinelite:tv:{id}:{season}:{episode}.
import { ProviderContext } from "../types";

export const PROVIDER_VALUE = "cinelite";
export const DEFAULT_BASE = "https://cinelite.st";
export const DEFAULT_TMDB_BASE = "https://api.themoviedb.org";
// Public TMDB api_key hardcoded in the CineLite bundle. Used
// only against api.themoviedb.org; a user-supplied tmdbApiKey
// setting overrides it.
const BUNDLED_TMDB_API_KEY = "4e44d9029b1270a757cddc766a1bcb63";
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

export async function getApiBase(
  providerContext: ProviderContext,
): Promise<string> {
  const override = await kvGetString(providerContext, "apiBaseUrl");
  return (override || DEFAULT_BASE).replace(/\/+$/, "");
}

export async function getTmdbBase(
  providerContext: ProviderContext,
): Promise<string> {
  const override = await kvGetString(providerContext, "tmdbBaseUrl");
  return (override || DEFAULT_TMDB_BASE).replace(/\/+$/, "");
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
  return kind === "tv"
    ? `${base}/watch/tv/${id}/1/1`
    : `${base}/watch/movie/${id}`;
}

export function movieStreamLink(id: string): string {
  return `cinelite:movie:${id}`;
}

export function episodeStreamLink(
  id: string,
  season: number,
  episode: number,
): string {
  return `cinelite:tv:${id}:${season}:${episode}`;
}

export function parseStreamLink(
  link: string,
): { id: string; season?: number; episode?: number } | null {
  if (!link) return null;
  const m = link.match(/^cinelite:(movie|tv):(\d+)(?::(\d+):(\d+))?$/);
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
  return `cinelite:menu:${id}`;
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
