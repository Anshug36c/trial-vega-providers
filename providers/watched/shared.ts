// Shared helpers for the Watched provider.
//
// Watched (watched.cx) is a Next.js site (assets on
// m.brightside.rest). Catalog/search data comes from
// page server actions on /movies and /shows
// (discover/search actions returning TMDB-shaped
// pages); home "Top ... of the week" rows and detail
// "item" objects (with per-season episodes via ?s={n})
// are parsed from SSR RSC flight payloads. Verified
// live 2026-12-21.
//
// Own playback fetches are Turnstile-gated
// (/api/vod/clearance), so streams resolve by TMDB id
// (cinepro + Jennifer/Zendaya) instead.
//
// Post links: /browse/movie/{id}, /browse/tv/{id}.
// Stream links are opaque: watched:movie:{id} /
// watched:tv:{id}:{season}:{episode}.
import { ProviderContext } from "../types";

export const PROVIDER_VALUE = "watched";
export const DEFAULT_BASE = "https://watched.cx";
export const DEFAULT_API_BASE = "https://watched.cx";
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

// GET a JSON path from the Watched TMDB proxy API (paths like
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

export function parseDetailLink(
  link: string,
): { id: string; type: MediaType } | null {
  if (!link) return null;
  const m = link.match(/\/(?:browse\/)?(movie|tv)\/(\d+)(?:\/\d+\/\d+)?(?:[?#].*)?$/);
  if (!m) return null;
  return { type: m[1] as MediaType, id: m[2] };
}

export function postLink(
  base: string,
  kind: MediaType,
  id: number,
): string {
  return `${base}/browse/${kind}/${id}`;
}

export function movieStreamLink(id: string): string {
  return `watched:movie:${id}`;
}

export function episodeStreamLink(
  id: string,
  season: number,
  episode: number,
): string {
  return `watched:tv:${id}:${season}:${episode}`;
}

export function parseStreamLink(
  link: string,
): { id: string; season?: number; episode?: number } | null {
  if (!link) return null;
  const m = link.match(/^watched:(movie|tv):(\d+)(?::(\d+):(\d+))?$/);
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
  return `watched:menu:${id}`;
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

// --- Watched (watched.cx) server-action + RSC helpers ---
// Catalog/search data comes from Next.js server actions
// on the /movies and /shows pages (verified live
// 2026-12-21). Action ids rotate on redeploy; if calls
// start failing, re-extract from the page chunks on
// m.brightside.rest.
export const ACTION_DISCOVER_MOVIES =
  "60ed17866023c2b9d956f8041171a877b11960cceb";
export const ACTION_SEARCH_MOVIES =
  "60d990e9336385a67c4ba1550f9959669411de900e";
export const ACTION_DISCOVER_SHOWS =
  "60079de5bbedde218dcc3aed6fcd8cd1506a9b1072";
export const ACTION_SEARCH_SHOWS =
  "60c258ef5aaa816e154f33250a0a1430b02c3b8722";
export const ACTION_TITLES_BY_IDS =
  "40991257d62bace9e15b813db0aa8db21fde38a05c";
export const ACTION_SEARCH_TITLES =
  "40b718a37386150e67f150894c7c4385aca3177c70";

// POST a Next.js server action and return its parsed
// flight result (the "1:" payload line).
export async function callAction<T>(
  providerContext: ProviderContext,
  signal: AbortSignal | undefined,
  pagePath: string,
  actionId: string,
  args: unknown[],
): Promise<T> {
  const base = await kvGetString(providerContext, "apiBaseUrl");
  const apiBase = (base || DEFAULT_API_BASE).replace(/\/+$/, "");
  const url = `${apiBase}${pagePath.startsWith("/") ? "" : "/"}${pagePath}`;
  const { data } = await providerContext.axios.post<string>(url, JSON.stringify(args), {
    headers: {
      ...providerContext.commonHeaders,
      "Content-Type": "text/plain;charset=UTF-8",
      "Next-Action": actionId,
      Accept: "text/x-component",
      Origin: apiBase,
      Referer: `${apiBase}/`,
    },
    responseType: "text",
    signal,
    timeout: 30000,
  });
  const text = typeof data === "string" ? data : JSON.stringify(data);
  for (const line of text.split("\n")) {
    if (line.startsWith("1:")) {
      try {
        return JSON.parse(line.slice(2)) as T;
      } catch {
        /* keep scanning */
      }
    }
  }
  throw new Error(`Watched: unexpected action response from ${pagePath}`);
}

// GET an SSR page and return its concatenated RSC flight
// text (self.__next_f.push string chunks, unescaped).
export async function fetchFlightText(
  providerContext: ProviderContext,
  signal: AbortSignal | undefined,
  url: string,
): Promise<string> {
  const { data } = await providerContext.axios.get<string>(url, {
    headers: {
      ...providerContext.commonHeaders,
      Accept: "text/html",
    },
    responseType: "text",
    signal,
    timeout: 30000,
  });
  const html = typeof data === "string" ? data : String(data ?? "");
  const parts: string[] = [];
  const re = /self\.__next_f\.push\(\[1,"((?:\\.|[^"\\])*)"\]\)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html)) !== null) {
    try {
      parts.push(JSON.parse(`"${m[1]}"`) as string);
    } catch {
      /* skip malformed chunk */
    }
  }
  return parts.join("\n");
}

// Parse the balanced JSON value starting at index `start`
// (assumes text[start] is '{' or '[').
export function extractBalancedJson(
  text: string,
  start: number,
): unknown {
  let depth = 0;
  let inStr = false;
  let esc = false;
  for (let j = start; j < text.length; j++) {
    const c = text[j];
    if (esc) {
      esc = false;
      continue;
    }
    if (c === "\\") {
      esc = true;
      continue;
    }
    if (c === '"') {
      inStr = !inStr;
      continue;
    }
    if (inStr) continue;
    if (c === "{" || c === "[") depth++;
    else if (c === "}" || c === "]") {
      depth--;
      if (depth === 0) {
        return JSON.parse(text.slice(start, j + 1));
      }
    }
  }
  throw new Error("Watched: unbalanced JSON in flight payload");
}

// Extract the detail "item" object embedded in a
// /browse/{movie|tv}/{id} page flight payload.
export function extractItemObject(flightText: string): Record<string, unknown> | null {
  const marker = '"item":{';
  const i = flightText.indexOf(marker);
  if (i < 0) return null;
  try {
    const v = extractBalancedJson(flightText, i + marker.length - 1);
    return v && typeof v === "object" ? (v as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}
