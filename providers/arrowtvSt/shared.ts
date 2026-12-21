// Shared helpers for the ArrowTV provider.
//
// ArrowTV (arrowtv.net) is a Next.js/React frontend over TMDB data. Its
// detail pages (/movie/{tmdbId}, /tv/{tmdbId}) server-render a serialized
// `t` object into the RSC flight payload inside <script> tags, e.g.:
//
//   {"t":{"id":693134,"type":"movie","title":"Dune: Part Two", ...
//    "imdbId":"tt15239678","seasons":[...], ...}}
//
// meta.ts parses that object out of the raw HTML (no fragile DOM
// scraping). The same parse yields the season list (season_number +
// episode_count) that episodes.ts needs to enumerate every season,
// because /api/tv-episodes only answers one season at a time.
//
// Stream links are opaque custom strings produced by meta.ts/episodes.ts
// and parsed back by stream.ts:
//   movie:  arrowtvst:movie:{tmdbId}
//   series: arrowtvst:tv:{tmdbId}:{season}:{episode}
import { ProviderContext } from "../types";

export const PROVIDER_VALUE = "arrowtvSt";
export const DEFAULT_BASE = "https://arrowtv.st";
export const TMDB_IMG = "https://image.tmdb.org/t/p";

export type MediaType = "movie" | "tv";

export interface ArrowSeason {
  season_number?: number;
  episode_count?: number;
  name?: string;
}

export interface ArrowDetail {
  t?: {
    id?: number;
    type?: string;
    title?: string;
    year?: string;
    years?: string;
    logo?: string | null;
    backdrop?: string | null;
    poster?: string | null;
    genres?: string[];
    runtime?: number | null;
    seasonsCount?: number;
    cert?: string;
    vote?: number;
    credit?: { label?: string; names?: string };
    overview?: string;
    rows?: { label?: string; value?: string }[];
    trailerKey?: string;
    imdbId?: string;
    releaseDate?: string;
    seasons?: ArrowSeason[];
    is4k?: boolean;
    [key: string]: unknown;
  };
}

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
  return `arrowtvst:movie:${id}`;
}

export function episodeStreamLink(
  id: string,
  season: number,
  episode: number,
): string {
  return `arrowtvst:tv:${id}:${season}:${episode}`;
}

export function parseStreamLink(
  link: string,
): { id: string; season?: number; episode?: number } | null {
  if (!link) return null;
  const m = link.match(/^arrowtvst:(movie|tv):(\d+)(?::(\d+):(\d+))?$/);
  if (!m) return null;
  if (m[1] === "movie") {
    return m[4] ? null : { id: m[2] };
  }
  if (!m[3] || !m[4]) return null;
  return { id: m[2], season: parseInt(m[3], 10), episode: parseInt(m[4], 10) };
}

export function episodesMenuLink(id: string): string {
  return `arrowtvst:menu:${id}`;
}

export function tmdbImage(path: string | null | undefined, size = "w500"): string {
  if (!path || typeof path !== "string") return "";
  if (path.startsWith("http://") || path.startsWith("https://")) return path;
  return `${TMDB_IMG}/${size}${path.startsWith("/") ? "" : "/"}${path}`;
}

/**
 * Extract the serialized detail object (`{"t": {...}}`) from an ArrowTV
 * detail page's RSC flight payload. The payload appears (HTML-escaped and
 * backslash-escaped) inside <script>self.__next_f.push(...) blocks:
 *   {\"t\":{\"id\":693134,\"type\":\"movie\",...}}
 * We unescape the whole document text first, then locate `"t":{` and
 * brace-match a balanced JSON object. Returns null when not found.
 */
export function extractDetail(html: string): ArrowDetail | null {
  if (!html) return null;
  const unescaped = html
    .replace(/\\u0026/g, "&")
    .replace(/\\u003c/gi, "<")
    .replace(/\\u003e/gi, ">")
    .replace(/\\"/g, '"')
    .replace(/\\\\/g, "\\");

  const marker = '"t":{';
  const start = unescaped.indexOf(marker);
  if (start < 0) return null;
  const objStart = start + marker.length - 1; // position of '{'

  let depth = 0;
  let inString = false;
  let escaped = false;
  for (let i = objStart; i < unescaped.length; i++) {
    const ch = unescaped[i];
    if (inString) {
      if (escaped) escaped = false;
      else if (ch === "\\") escaped = true;
      else if (ch === '"') inString = false;
      continue;
    }
    if (ch === '"') inString = true;
    else if (ch === "{") depth++;
    else if (ch === "}") {
      depth--;
      if (depth === 0) {
        const slice = unescaped.slice(objStart, i + 1);
        try {
          const parsed = JSON.parse(slice) as NonNullable<ArrowDetail["t"]>;
          return { t: parsed };
        } catch {
          return null;
        }
      }
    }
  }
  return null;
}
