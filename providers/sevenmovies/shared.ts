// Shared helpers for the 7Movies provider.
//
// 7Movies (7movies.mn) is a Next.js frontend over TMDB data. Unlike
// its sister sites it exposes a small JSON API on the same origin
// (verified live 2026-12-21):
//   GET /api/discover?type={movie|tv}&page={n}[&genre={tmdbGenreId}]
//       [&lang={ja|ko|...}][&year={yyyy}]
//     -> {items:[{id,title,year,releaseDate,rating,mediaType,genre,
//                 poster,backdrop,logo}], page, totalPages, totalResults}
//   GET /api/search?q={query} -> {results:[...], people:[...]}
//   GET /api/detail?id={id}&type={movie|tv}
//     -> {detail:{...TMDB-shaped detail incl. genres/credits...},
//         episodes:[...]}   (TV detail omits external_ids/imdb)
//   GET /api/tv/{id}/season/{n} -> {episodes:[...]} (TMDB-shaped)
//   GET /api/downloads?id={id}&type={movie|tv}[&season&episode]
//     -> {rows:[{file,quality,size,bytes,languages,tags,source,token}]}
//   GET /api/downloads/file?t={token} -> {url} (presigned R2 MKV URL)
//
// Playback is resolved by stream.ts. The site's own Vidrift player
// (embed.vidrift.net/api/boot/*) sits behind Cloudflare bot rules
// that 403 non-browser clients even with a minted playback token, so
// stream.ts instead uses the same public backends the site's Cinezo
// fallback embed uses (Jennifer/PunkFlix + Zendaya/Yenime, verified
// live) plus the site's direct-file downloads above.
//
// Series IMDb ids come from the shared TMDB proxy
// (db.wecollege.net/3, also used by the racz provider) because
// /api/detail for TV carries no external_ids.
//
// Post links use the site's detail routes /movie/{tmdbId} and
// /tv/{tmdbId}; meta.ts parses the ID back out. Stream links are
// opaque: sevenmovies:movie:{id} / sevenmovies:tv:{id}:{s}:{e}.
import { ProviderContext } from "../types";

export const PROVIDER_VALUE = "sevenmovies";
export const DEFAULT_BASE = "https://7movies.mn";
export const DEFAULT_TMDB_BASE = "https://db.wecollege.net/3";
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

// GET a JSON path from the 7Movies site API (same origin).
export async function apiGet<T>(
  providerContext: ProviderContext,
  signal: AbortSignal | undefined,
  apiPath: string,
  params: Record<string, string> = {},
): Promise<T> {
  const base = await getApiBase(providerContext);
  const query = new URLSearchParams(params).toString();
  const url = `${base}/api/${apiPath}${query ? `?${query}` : ""}`;
  const { data } = await providerContext.axios.get<T>(url, {
    headers: {
      ...providerContext.commonHeaders,
      Accept: "application/json",
    },
    signal,
    timeout: 30000,
  });
  return data;
}

// GET a JSON path from the shared TMDB proxy (TV imdb lookup only).
export async function tmdbGet<T>(
  providerContext: ProviderContext,
  signal: AbortSignal | undefined,
  tmdbPath: string,
  params: Record<string, string> = {},
): Promise<T> {
  const base = await getTmdbBase(providerContext);
  const query = new URLSearchParams(params).toString();
  const url = `${base}/${tmdbPath}${query ? `?${query}` : ""}`;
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
  const m = link.match(
    /\/(movie|tv)\/(\d+)(?:\/watch)?\/?(?:[?#].*)?$/,
  );
  if (!m) return null;
  return { type: m[1] as MediaType, id: m[2] };
}

export function movieStreamLink(id: string): string {
  return `sevenmovies:movie:${id}`;
}

export function episodeStreamLink(
  id: string,
  season: number,
  episode: number,
): string {
  return `sevenmovies:tv:${id}:${season}:${episode}`;
}

export function parseStreamLink(
  link: string,
): { id: string; season?: number; episode?: number } | null {
  if (!link) return null;
  const m = link.match(/^sevenmovies:(movie|tv):(\d+)(?::(\d+):(\d+))?$/);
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
  return `sevenmovies:menu:${id}`;
}

export function tmdbImage(
  path: string | null | undefined,
  size = "w500",
): string {
  if (!path || typeof path !== "string") return "";
  if (path.startsWith("http://") || path.startsWith("https://")) return path;
  return `${TMDB_IMG}/${size}${path.startsWith("/") ? "" : "/"}${path}`;
}
