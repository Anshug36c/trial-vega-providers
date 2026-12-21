// Shared helpers for the Vumeto provider.
//
// Vumeto (vumeto.live) is a hand-rolled vanilla-JS SPA (no Next). Its
// data layer is a small JSON API on the same origin (verified live
// 2026-12-21):
//   GET /api/home                    -> {items:[...]} curated rows
//   GET /api/trending?type=all&window=week -> {items:[...]}
//   GET /api/search?q={q}            -> {items:[...]}
//   GET /api/title?id={id}&type={movie|tv} -> {item}
//   GET /api/season?id={id}&season={n}     -> {episodes:[...]}
// Items carry TMDB ids plus full artwork URLs. They do NOT carry an
// imdb id, so meta.ts fills it in from the Racz TMDB proxy
// (db.wecollege.net/3, already used by the racz provider).
//
// Playback is resolved by stream.ts against the player host
// (player.vumeto.live, see stream.ts for the protocol).
//
// Post links use the site's hash routes:
//   #/movies/{id}  (movie detail)
//   #/series/{id}  (series detail)
//   #/anime/{id}   (anime detail — streams via episode links)
// meta.ts parses the id back out. Stream links are opaque:
//   vumeto:movie:{tmdbId} / vumeto:tv:{tmdbId}:{season}:{episode}
//   vumeto:anime-movie:{tmdbId} / vumeto:anime-tv:{tmdbId}:{season}:{episode}
import { ProviderContext } from "../types";

export const PROVIDER_VALUE = "vumeto";
export const DEFAULT_BASE = "https://vumeto.live";
export const DEFAULT_PLAYER_BASE = "https://player.vumeto.live";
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

export async function getPlayerBase(
  providerContext: ProviderContext,
): Promise<string> {
  const override = await kvGetString(providerContext, "playerBaseUrl");
  return (override || DEFAULT_PLAYER_BASE).replace(/\/+$/, "");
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

// GET a JSON path from the Vumeto API (site origin).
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

// GET a JSON path from the shared TMDB proxy (imdb lookup only).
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

export interface VumetoItem {
  id?: number;
  kind?: string; // "movies" | "series" | "anime" | "cartoons"
  type?: string; // "movie" | "tv"
  title?: string;
  poster?: string;
  backdrop?: string;
  logo?: string;
}

const KIND_ROUTE: Record<string, string> = {
  movies: "movies",
  series: "series",
  anime: "anime",
  cartoons: "cartoons",
};

export function parseDetailLink(
  link: string,
): { id: string; type: MediaType; isAnime: boolean } | null {
  if (!link) return null;
  const m = link.match(
    /\/#\/(movies|series|cartoons|anime)\/(\d+)(?:[/?#].*)?$/,
  );
  if (!m) return null;
  return {
    id: m[2],
    type: m[1] === "movies" ? "movie" : "tv",
    isAnime: m[1] === "anime",
  };
}

export function detailLink(item: VumetoItem): string | null {
  if (!item || typeof item.id !== "number" || !Number.isFinite(item.id)) {
    return null;
  }
  const kind = item.kind && KIND_ROUTE[item.kind] ? item.kind : "movies";
  return `${DEFAULT_BASE}/#/${KIND_ROUTE[kind]}/${item.id}`;
}

export function movieStreamLink(id: string): string {
  return `vumeto:movie:${id}`;
}

export function episodeStreamLink(
  id: string,
  season: number,
  episode: number,
): string {
  return `vumeto:tv:${id}:${season}:${episode}`;
}

export function animeMovieStreamLink(id: string): string {
  return `vumeto:anime-movie:${id}`;
}

export function animeEpisodeStreamLink(
  id: string,
  season: number,
  episode: number,
): string {
  return `vumeto:anime-tv:${id}:${season}:${episode}`;
}

export function parseStreamLink(
  link: string,
): {
  id: string;
  isAnime: boolean;
  season?: number;
  episode?: number;
} | null {
  if (!link) return null;
  const m = link.match(
    /^vumeto:(anime-movie|anime-tv|movie|tv):(\d+)(?::(\d+):(\d+))?$/,
  );
  if (!m) return null;
  const kind = m[1];
  const isAnime = kind.startsWith("anime");
  if (kind === "movie" || kind === "anime-movie") {
    return m[3] ? null : { id: m[2], isAnime };
  }
  if (!m[3] || !m[4]) return null;
  return {
    id: m[2],
    isAnime,
    season: parseInt(m[3], 10),
    episode: parseInt(m[4], 10),
  };
}

export function episodesMenuLink(id: string): string {
  return `vumeto:menu:${id}`;
}

export function tmdbImage(
  path: string | null | undefined,
  size = "w500",
): string {
  if (!path || typeof path !== "string") return "";
  if (path.startsWith("http://") || path.startsWith("https://")) return path;
  return `${TMDB_IMG}/${size}${path.startsWith("/") ? "" : "/"}${path}`;
}
