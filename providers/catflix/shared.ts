// Shared helpers for the Catflix provider.
//
// Catflix (catflix.mov) is a SvelteKit frontend. Its catalog data
// comes from an open TMDB proxy worker published in the site's
// /config.js (verified live 2026-12-21):
//   TMDB_PROXY_URL = https://epfopf2vba.chandlerjaramillojxcs.workers.dev
//   GET {proxy}/3/{tmdb-path} -> standard TMDB JSON
// (discover/search/trending/detail/season all pass through).
//
// The site's own playback scrapers (FED API/Febbox, extension
// scrapers) sit behind a Cap proof-of-work signing layer
// (SOURCES_API_URL=edge.catflix.mov, X-Token after /cap/... solve),
// so — like the 7Movies provider — stream.ts resolves titles
// through the public Cinezo-family backends (Jennifer/PunkFlix +
// Zendaya/Yenime) by TMDB id instead of driving Catflix's player.
//
// Post links use the site's media routes:
//   /media/tmdb-movie-{id}-{slug} / /media/tmdb-tv-{id}-{slug}
// Stream links are opaque: catflix:movie:{id} /
// catflix:tv:{id}:{season}:{episode}.
import { ProviderContext } from "../types";

export const PROVIDER_VALUE = "catflix";
export const DEFAULT_BASE = "https://catflix.mov";
export const DEFAULT_TMDB_BASE =
  "https://epfopf2vba.chandlerjaramillojxcs.workers.dev";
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

// GET a JSON path from the Catflix TMDB proxy (standard TMDB API,
// /3 prefix included here — pass paths like "discover/movie").
export async function tmdbGet<T>(
  providerContext: ProviderContext,
  signal: AbortSignal | undefined,
  tmdbPath: string,
  params: Record<string, string> = {},
): Promise<T> {
  const base = await getTmdbBase(providerContext);
  const query = new URLSearchParams(params).toString();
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

export function slugify(title: string): string {
  return title
    .toLowerCase()
    .replace(/[''.]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

export function parseDetailLink(
  link: string,
): { id: string; type: MediaType } | null {
  if (!link) return null;
  const m = link.match(/tmdb-(movie|tv)-(\d+)/);
  if (m) return { type: m[1] as MediaType, id: m[2] };
  const m2 = link.match(/\/(movie|tv)\/(\d+)(?:\/watch)?\/?(?:[?#].*)?$/);
  if (m2) return { type: m2[1] as MediaType, id: m2[2] };
  return null;
}

export function postLink(
  base: string,
  kind: MediaType,
  id: number,
  title?: string,
): string {
  const slug = title ? slugify(title) : "";
  return `${base}/media/tmdb-${kind}-${id}${slug ? `-${slug}` : ""}`;
}

export function movieStreamLink(id: string): string {
  return `catflix:movie:${id}`;
}

export function episodeStreamLink(
  id: string,
  season: number,
  episode: number,
): string {
  return `catflix:tv:${id}:${season}:${episode}`;
}

export function parseStreamLink(
  link: string,
): { id: string; season?: number; episode?: number } | null {
  if (!link) return null;
  const m = link.match(/^catflix:(movie|tv):(\d+)(?::(\d+):(\d+))?$/);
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
  return `catflix:menu:${id}`;
}

export function tmdbImage(
  path: string | null | undefined,
  size = "w500",
): string {
  if (!path || typeof path !== "string") return "";
  if (path.startsWith("http://") || path.startsWith("https://")) return path;
  return `${TMDB_IMG}/${size}${path.startsWith("/") ? "" : "/"}${path}`;
}
