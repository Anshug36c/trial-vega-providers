// Shared helpers for the ThugTV provider.
//
// ThugTV (thug.st) is a Next.js site (verified
// live 2026-12-21) whose own origin proxies TMDB
// keylessly (the client sends an empty api_key= and the
// proxy injects its own):
//   GET https://thug.st/api/tmdb/{path}
//     (discover/trending/search/movie/tv/season...)
// Routes: /movie/{tmdbId}, /tv/{tmdbId} (numeric).
// Catalog/search/meta/episodes all use the proxy
// (daily genres filtered in-code). Own playback is a
// picker of iframe embeds (vidbolt/vidly/vidcore/
// vidrift/videasy/cinezo/...) — streams resolve by
// TMDB id instead (cinepro + Jennifer/Zendaya).
// Stream links are opaque:
// thug:movie:{id} / thug:tv:{id}:{season}:{episode}.
import { ProviderContext } from "../types";

export const PROVIDER_VALUE = "thug";
export const DEFAULT_BASE = "https://thugtv.cc";
export const DEFAULT_API_BASE = "https://api.themoviedb.org/3";
export const DEFAULT_PLAYER_BASE = "https://www.chillflix.pw";
export const DEFAULT_TMDB_BASE = "https://api.themoviedb.org";
// Public TMDB api_key (shared bundle key). Used
// only against api.themoviedb.org; a user-supplied tmdbApiKey
// setting overrides it.
const BUNDLED_TMDB_API_KEY = "ea021b3b0775c8531592713ab727f254";
// TMDB read-access JWT shipped in the site bundle
// (verified live 2026-12-21).
const BUNDLED_TMDB_JWT = "eyJhbGciOiJIUzI1NiJ9.eyJhdWQiOiI5MTY0MzE2YmMwZmRlYWFhZGE3YjdhN2ZiZjdhNzI2NCIsIm5iZiI6MTc4ODIzMzUwOS42MDQsInN1YiI6IjZhOTY0NzI1MWEyYWY4OGE2YThlYTNhNSIsInNjb3BlcyI6WyJhcGlfcmVhZCJdLCJ2ZXJzaW9uIjoxfQ.t_K_hRTWzD1WizFUNRi6z9fq5Bq9D36eNTL_6mwiyww";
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

// GET a JSON path from the ThugTV TMDB proxy API (paths like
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
      ...(apiBase === DEFAULT_API_BASE
        ? { Authorization: `Bearer ${BUNDLED_TMDB_JWT}` }
        : {}),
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
  const m = link.match(
    /\/(movie|tv)\/(v_[a-z0-9]+_[0-9a-f]+|\d+)(?:\/\d+\/\d+)?(?:[?#].*)?$/,
  );
  if (!m) return null;
  const id = decodeTitleId(m[2]) ?? (/^\d+$/.test(m[2]) ? m[2] : null);
  if (!id) return null;
  return { type: m[1] as MediaType, id };
}

export function postLink(
  base: string,
  kind: MediaType,
  id: number,
): string {
  return `${base}/${kind}/${encodeTitleId(id)}`;
}

export function movieStreamLink(id: string): string {
  return `thug:movie:${id}`;
}

export function episodeStreamLink(
  id: string,
  season: number,
  episode: number,
): string {
  return `thug:tv:${id}:${season}:${episode}`;
}

export function parseStreamLink(
  link: string,
): { id: string; season?: number; episode?: number } | null {
  if (!link) return null;
  const m = link.match(/^thug:(movie|tv):(\d+)(?::(\d+):(\d+))?$/);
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
  return `thug:menu:${id}`;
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

// --- ThugTV vault id codec ---
// Title links obfuscate TMDB ids as
// /{movie|tv}/v_{tag}_{hex} (salt
// "thuk_vault_salt_2026_x"). Ported from the site
// bundle (module 39651), verified round-trip
// against live hrefs 2026-12-21.
const VAULT_SALT = "thuk_vault_salt_2026_x";

function vaultKeystream(seed: string, length = 20): string {
  let out = "";
  for (let r = 0; r < length; r++) {
    out += (
      (31 * seed.charCodeAt(r % seed.length) +
        17 * VAULT_SALT.charCodeAt(r % VAULT_SALT.length) +
        13 * r) %
      256
    )
      .toString(16)
      .padStart(2, "0");
  }
  return out;
}

function vaultTag(idStr: string): string {
  const alpha = "abcdefghijklmnopqrstuvwxyz0123456789";
  let o = 0x811c9dc5;
  const n = `${idStr}:${VAULT_SALT}:salt`;
  for (let e = 0; e < n.length; e++) {
    o ^= n.charCodeAt(e);
    o = Math.imul(o, 0x1000193);
  }
  let cur = o >>> 0;
  let tag = "";
  for (let e = 0; e < 6; e++) {
    tag += alpha.charAt(cur % alpha.length);
    cur = Math.imul(cur ^ (31 * e), 0x1000193) >>> 0;
  }
  return tag;
}

export function decodeTitleId(seg: string): string | null {
  if (!seg || /^\d+$/.test(seg) || !seg.startsWith("v_")) return null;
  const parts = seg.split("_");
  if (parts.length !== 3) return null;
  const [, a, hex] = parts;
  if (!a || !hex || hex.length % 2 !== 0) return null;
  const ks = vaultKeystream(a, 24);
  let out = "";
  for (let e = 0; e < hex.length / 2; e++) {
    const at = (2 * e) % ks.length;
    out += String.fromCharCode(
      parseInt(hex.slice(2 * e, 2 * e + 2), 16) ^
        parseInt(ks.slice(at, at + 2), 16),
    );
  }
  return /^\d+$/.test(out) ? out : null;
}

export function encodeTitleId(id: number): string {
  const t = String(id);
  const a = vaultTag(t);
  const ks = vaultKeystream(a, 24);
  let hex = "";
  for (let e = 0; e < t.length; e++) {
    hex += (t.charCodeAt(e) ^ parseInt(ks.slice(2 * e, 2 * e + 2), 16))
      .toString(16)
      .padStart(2, "0");
  }
  return `v_${a}_${hex}`;
}
