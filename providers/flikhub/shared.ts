// Shared helpers for the FlikHub provider.
//
// FlikHub (flikhub.net) is a Next.js TMDB frontend. Unlike ArrowTV it
// exposes a generic TMDB proxy: `GET /api/tmdb/{tmdb-path}` forwards to
// api.themoviedb.org (discover / trending / search / details / season
// episodes all verified live 2026-12-21). Catalog, search, meta and
// episodes therefore use plain TMDB-shaped JSON — no HTML scraping.
//
// Playback: FlikHub's watch pages (/watch/movie/{id},
// /watch/tv/{id}/{season}/{episode}) embed player.cinezo.live, whose
// backends resolve TMDB IDs (see stream.ts).
//
// Post links use the site's detail routes /movie/{tmdbId} and
// /tv/{tmdbId}; meta.ts parses the ID back out. Stream links are
// opaque: flikhub:movie:{id} / flikhub:tv:{id}:{season}:{episode}.
import { ProviderContext } from "../types";

export const PROVIDER_VALUE = "flikhub";
export const DEFAULT_BASE = "https://flikhub.net";
export const TMDB_IMG = "https://image.tmdb.org/t/p";

export type MediaType = "movie" | "tv";

export async function getApiBase(
  providerContext: ProviderContext,
): Promise<string> {
  let base = DEFAULT_BASE;
  try {
    const override = await providerContext.kvStore?.get<string>("apiBaseUrl");
    if (typeof override === "string" && override.trim()) {
      base = override.trim().replace(/\/+$/, "");
    }
  } catch {
    // kvStore absent in CLI tests — use the default host.
  }
  return base;
}

export function parseDetailLink(
  link: string,
): { id: string; type: MediaType } | null {
  if (!link) return null;
  const m = link.match(/\/(movie|tv)\/(\d+)\/?(?:[?#].*)?$/);
  if (!m) return null;
  return { type: m[1] as MediaType, id: m[2] };
}

export function movieStreamLink(id: string): string {
  return `flikhub:movie:${id}`;
}

export function episodeStreamLink(
  id: string,
  season: number,
  episode: number,
): string {
  return `flikhub:tv:${id}:${season}:${episode}`;
}

export function parseStreamLink(
  link: string,
): { id: string; season?: number; episode?: number } | null {
  if (!link) return null;
  const m = link.match(/^flikhub:(movie|tv):(\d+)(?::(\d+):(\d+))?$/);
  if (!m) return null;
  if (m[1] === "movie") {
    return m[4] ? null : { id: m[2] };
  }
  if (!m[3] || !m[4]) return null;
  return { id: m[2], season: parseInt(m[3], 10), episode: parseInt(m[4], 10) };
}

export function episodesMenuLink(id: string): string {
  return `flikhub:menu:${id}`;
}

export function tmdbImage(path: string | null | undefined, size = "w500"): string {
  if (!path || typeof path !== "string") return "";
  if (path.startsWith("http://") || path.startsWith("https://")) return path;
  return `${TMDB_IMG}/${size}${path.startsWith("/") ? "" : "/"}${path}`;
}

export async function tmdbGet<T>(
  providerContext: ProviderContext,
  signal: AbortSignal | undefined,
  tmdbPath: string,
  params: Record<string, string> = {},
): Promise<T> {
  const base = await getApiBase(providerContext);
  const query = new URLSearchParams(params).toString();
  const url = `${base}/api/tmdb/${tmdbPath}${query ? `?${query}` : ""}`;
  const { data } = await providerContext.axios.get<T>(url, {
    headers: {
      ...providerContext.commonHeaders,
      Referer: `${base}/`,
      Accept: "application/json",
    },
    signal,
    timeout: 30000,
  });
  return data;
}
