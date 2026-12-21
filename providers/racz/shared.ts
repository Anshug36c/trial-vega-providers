// Shared helpers for the Racz provider.
//
// Racz (www.racz.to) is a Next.js TMDB frontend. Catalog/search/detail/
// episodes data comes from its TMDB proxy:
//   GET https://db.wecollege.net/3/{tmdb-path}   (the site's own
//   frontend uses baseURL https://db.wecollege.net/3 — verified live
//   2026-12-21: discover / trending / search / details (incl.
//   external_ids) / season episodes / genre lists, no auth).
// Responses are plain TMDB-shaped JSON — no HTML scraping needed.
//
// Playback is resolved by stream.ts against the site's stream API
// (https://api.wecollege.net/{city}/sources with a per-title seed +
// payload decryption — see stream.ts).
//
// Post links use the site's detail routes /movie/{tmdbId} and
// /tv/{tmdbId}; meta.ts parses the ID back out. Stream links are
// opaque: racz:movie:{id} / racz:tv:{id}:{season}:{episode}.
import { ProviderContext } from "../types";

export const PROVIDER_VALUE = "racz";
export const DEFAULT_BASE = "https://www.racz.to";
export const DEFAULT_TMDB_BASE = "https://db.wecollege.net/3";
export const DEFAULT_STREAM_API = "https://api.wecollege.net";
export const TMDB_IMG = "https://image.tmdb.org/t/p";

export type MediaType = "movie" | "tv";

async function kvGetString(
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
  // Site base (used for webUrl). Not overridable — detail pages live on
  // www.racz.to; the TMDB/stream API overrides are separate settings.
  return DEFAULT_BASE;
}

export async function getTmdbBase(
  providerContext: ProviderContext,
): Promise<string> {
  const override = await kvGetString(providerContext, "tmdbBaseUrl");
  return (override || DEFAULT_TMDB_BASE).replace(/\/+$/, "");
}

export async function getStreamApiBase(
  providerContext: ProviderContext,
): Promise<string> {
  const override = await kvGetString(providerContext, "streamApiUrl");
  return (override || DEFAULT_STREAM_API).replace(/\/+$/, "");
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

export function parseDetailLink(
  link: string,
): { id: string; type: MediaType } | null {
  if (!link) return null;
  const m = link.match(/\/(movie|tv)\/(\d+)(?:[/?#].*)?$/);
  if (!m) return null;
  return { type: m[1] as MediaType, id: m[2] };
}

export function movieStreamLink(id: string): string {
  return `racz:movie:${id}`;
}

export function episodeStreamLink(
  id: string,
  season: number,
  episode: number,
): string {
  return `racz:tv:${id}:${season}:${episode}`;
}

export function parseStreamLink(
  link: string,
): { id: string; season?: number; episode?: number } | null {
  if (!link) return null;
  const m = link.match(/^racz:(movie|tv):(\d+)(?::(\d+):(\d+))?$/);
  if (!m) return null;
  if (m[1] === "movie") {
    return m[4] ? null : { id: m[2] };
  }
  if (!m[3] || !m[4]) return null;
  return { id: m[2], season: parseInt(m[3], 10), episode: parseInt(m[4], 10) };
}

export function episodesMenuLink(id: string): string {
  return `racz:menu:${id}`;
}

export function tmdbImage(path: string | null | undefined, size = "w500"): string {
  if (!path || typeof path !== "string") return "";
  if (path.startsWith("http://") || path.startsWith("https://")) return path;
  return `${TMDB_IMG}/${size}${path.startsWith("/") ? "" : "/"}${path}`;
}

// The stream API (api.wecollege.net) rejects requests that lack a full
// browser header set (403 {"error":"forbidden"} with plain axios/curl
// headers — verified live 2026-12-21). The TMDB proxy on
// db.wecollege.net accepts the sandbox commonHeaders as-is.
export const BROWSER_HEADERS: Record<string, string> = {
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  Accept: "application/json, text/plain, */*",
  "Accept-Language": "en-US,en;q=0.9",
  Origin: DEFAULT_BASE,
  "sec-ch-ua": '"Chromium";v="131", "Google Chrome";v="131", "Not_A Brand";v="24"',
  "sec-ch-ua-mobile": "?0",
  "sec-ch-ua-platform": '"Windows"',
  "Sec-Fetch-Dest": "empty",
  "Sec-Fetch-Mode": "cors",
  "Sec-Fetch-Site": "cross-site",
};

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
