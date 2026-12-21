// Shared helpers for the Sleepy provider.
//
// Sleepy (sleepy.lat) is a client-side SPA (verified live
// 2026-12-21) that reads TMDB directly in the browser
// (bundled TMDB key; CORS/m3u8 proxy fallbacks on
// doze/nap.sleepy.lat). Routes:
//   /m/{slug}-{tmdbId}      movies
//   /s/{slug}-{tmdbId}      TV shows
//   /a/{slug}-{anilistId}   anime (AniList ids; meta
//                           resolves to TMDB by title)
// Catalog/search/meta/episodes therefore use TMDB
// directly. Playback sources come from the dream backend
// engine JS (Turnstile-gated, SRI-pinned file served from
// dream.sleepy.lat/meta) — not driven; streams resolve by
// TMDB id instead (cinepro + Jennifer/Zendaya).
// Stream links are opaque:
// sleepy:movie:{id} / sleepy:tv:{id}:{season}:{episode}.
import { ProviderContext } from "../types";

export const PROVIDER_VALUE = "sleepy";
export const DEFAULT_BASE = "https://sleepy.lat";
export const DEFAULT_API_BASE = "https://sleepy.lat";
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

// GET a JSON path from the Sleepy site API (paths like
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

export function slugifyTitle(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export interface ParsedDetailLink {
  id: string;
  type: MediaType;
  /** "a" links carry AniList ids, not TMDB ids. */
  isAnimeLink?: boolean;
  slugTitle?: string;
}

export function parseDetailLink(link: string): ParsedDetailLink | null {
  if (!link) return null;
  const m = link.match(/\/(m|s|a)\/([\w-]{1,240})(?:[?#].*)?$/);
  if (!m) return null;
  const seg = m[2];
  const idMatch = seg.match(/(\d+)$/);
  if (!idMatch) return null;
  const slugTitle = seg
    .replace(/-?\d+$/, "")
    .split("-")
    .filter(Boolean)
    .join(" ");
  if (m[1] === "m") return { type: "movie", id: idMatch[1], slugTitle };
  if (m[1] === "a") {
    return { type: "tv", id: idMatch[1], isAnimeLink: true, slugTitle };
  }
  return { type: "tv", id: idMatch[1], slugTitle };
}

export function postLink(
  base: string,
  kind: MediaType,
  id: number,
  title?: string,
): string {
  const prefix = kind === "movie" ? "m" : "s";
  const slug = title ? slugifyTitle(title) : "";
  return `${base}/${prefix}/${slug ? `${slug}-` : ""}${id}`;
}

export function movieStreamLink(id: string): string {
  return `sleepy:movie:${id}`;
}

export function episodeStreamLink(
  id: string,
  season: number,
  episode: number,
): string {
  return `sleepy:tv:${id}:${season}:${episode}`;
}

export function parseStreamLink(
  link: string,
): { id: string; season?: number; episode?: number } | null {
  if (!link) return null;
  const m = link.match(/^sleepy:(movie|tv):(\d+)(?::(\d+):(\d+))?$/);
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
  return `sleepy:menu:${id}`;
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
