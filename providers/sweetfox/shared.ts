// Shared helpers for the SweetFox provider.
//
// SweetFox (sweetfox.st) is a vanilla-JS SPA. Its catalog data
// comes from TMDB directly; the site fetches its api_key at
// runtime from a public freekeys file (catalog-engine.js
// liveApi(): raw.githubusercontent.com/rickylawson/freekeys,
// first tmdb_keys entry; verified live 2026-12-21):
//   GET https://api.themoviedb.org/3/{path}?api_key=...&language=en-US
// The provider mirrors that lookup (cached per process) with a
// bundled-key fallback and a tmdbApiKey setting override.
//
// Playback is resolved by stream.ts. The site embeds iframe
// players (VidQueen/VidGold/VidRift/Cinezo/VidCine/Vidora...),
// which are not direct media URLs, so stream.ts resolves the
// same title through the public Cinezo-family backends
// (Jennifer/PunkFlix + Zendaya/Yenime) by TMDB id — the
// verified approach used by the 7Movies/Catflix providers.
//
// Post links use the site's hash routes #title/{type}/{id};
// meta.ts parses the ID/type back out. Stream links are
// opaque: sweetfox:movie:{id} /
// sweetfox:tv:{id}:{season}:{episode}.
import { ProviderContext } from "../types";

export const PROVIDER_VALUE = "sweetfox";
export const DEFAULT_BASE = "https://sweetfox.st";
export const DEFAULT_TMDB_BASE = "https://api.themoviedb.org";
// Fallback TMDB api_key (first freekeys entry at build time),
// used only if the runtime freekeys fetch fails. A
// user-supplied tmdbApiKey setting overrides both.
const BUNDLED_TMDB_API_KEY = "fb7bb23f03b6994dafc674c074d01761";
const FREEKEYS_URL =
  "https://raw.githubusercontent.com/rickylawson/freekeys/master/index.js";
let cachedFreeKey: string | null = null;
let freeKeyPromise: Promise<string> | null = null;

// Mirror the site's runtime key lookup: fetch the public
// freekeys file and take the first tmdb_keys entry. Cached for
// the process; returns "" on any failure (caller falls back).
function fetchFreeKey(providerContext: ProviderContext): Promise<string> {
  if (cachedFreeKey) return Promise.resolve(cachedFreeKey);
  if (!freeKeyPromise) {
    freeKeyPromise = (async (): Promise<string> => {
      try {
        const { data } = await providerContext.axios.get<string>(
          FREEKEYS_URL,
          { responseType: "text", timeout: 15000 },
        );
        const text = typeof data === "string" ? data : String(data ?? "");
        const m = text.match(/tmdb_keys\s*=\s*\[\s*'([^']+)'/);
        if (m && m[1]) {
          cachedFreeKey = m[1];
          return cachedFreeKey;
        }
      } catch {
        // fall through to bundled key
      }
      return "";
    })();
  }
  return freeKeyPromise;
}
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
  if (!("api_key" in finalParams) && base === DEFAULT_TMDB_BASE) {
    const userKey = await kvGetString(providerContext, "tmdbApiKey");
    let key = userKey;
    if (!key) key = await fetchFreeKey(providerContext);
    if (!key) key = BUNDLED_TMDB_API_KEY;
    if (key) finalParams.api_key = key;
  } else if (!("api_key" in finalParams)) {
    const userKey = await kvGetString(providerContext, "tmdbApiKey");
    if (userKey) finalParams.api_key = userKey;
  }
  if (!("language" in finalParams) && base === DEFAULT_TMDB_BASE) {
    finalParams.language = "en-US";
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
  const m = link.match(/#title\/(movie|tv)\/(\d+)/);
  if (!m) return null;
  return { type: m[1] as MediaType, id: m[2] };
}

export function postLink(
  base: string,
  kind: MediaType,
  id: number,
): string {
  return `${base}/#title/${kind}/${id}`;
}

export function movieStreamLink(id: string): string {
  return `sweetfox:movie:${id}`;
}

export function episodeStreamLink(
  id: string,
  season: number,
  episode: number,
): string {
  return `sweetfox:tv:${id}:${season}:${episode}`;
}

export function parseStreamLink(
  link: string,
): { id: string; season?: number; episode?: number } | null {
  if (!link) return null;
  const m = link.match(/^sweetfox:(movie|tv):(\d+)(?::(\d+):(\d+))?$/);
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
  return `sweetfox:menu:${id}`;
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
