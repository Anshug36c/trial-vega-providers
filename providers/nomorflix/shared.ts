// Shared helpers for the NomorFlix provider.
//
// NomorFlix (nomorflix.cc; mirror nomorflix.cc) is a
// React SPA whose content API returns AES-256-GCM
// encrypted JSON (base64; iv = first 12 bytes, tag
// last 16) signaled by the `x-enc: 1` response
// header. Keys ship in the client bundle (verified
// live 2026-12-21): a default key plus a small
// keyring keyed by `x-enc-kv` versions. Decryption
// is pure JS below (CTR mode; tag verification is
// replaced by JSON validation when trying keys).
// Routes: /movie/{tmdbId}, /tv/{tmdbId} (numeric).
// Stream links are opaque:
// nomorflix:movie:{id} / nomorflix:tv:{id}:{season}:{episode}.
import { ProviderContext } from "../types";

export const PROVIDER_VALUE = "nomorflix";
export const DEFAULT_BASE = "https://nomorflix.cc";
export const DEFAULT_API_BASE = "https://nomorflix.cc";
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

// GET a JSON path from the NomorFlix encrypted API
// (paths like "library/browse/movies" — no leading
// slash). Responses marked x-enc: 1 are decrypted
// with the bundled keyring before JSON parsing.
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
  const resp = await providerContext.axios.get<string>(url, {
    headers: {
      ...providerContext.commonHeaders,
      Referer: `${DEFAULT_BASE}/`,
      Accept: "application/json",
      "Accept-Encoding": "identity",
    },
    responseType: "text",
    signal,
    timeout: 30000,
  });
  let data: unknown = resp.data;
  if (typeof data === "string") {
    const text = data.trim();
    const enc = getHeaderValue(resp.headers, "x-enc");
    if (enc === "1" || (text.length > 0 && text[0] !== "{" && text[0] !== "[")) {
      const plain = await decryptPayloadText(
        text,
        getHeaderValue(resp.headers, "x-enc-kv"),
        getHeaderValue(resp.headers, "x-enc-z") === "1",
      );
      data = JSON.parse(plain);
    } else if (text.length > 0) {
      data = JSON.parse(text);
    }
  }
  return data as T;
}

function getHeaderValue(headers: unknown, name: string): string {
  if (!headers) return "";
  const h = headers as Record<string, unknown> & {
    get?: (n: string) => string | null;
  };
  if (typeof h.get === "function") {
    try {
      return h.get(name) || "";
    } catch {
      return "";
    }
  }
  const key = Object.keys(h).find((k) => k.toLowerCase() === name);
  if (!key) return "";
  const v = h[key];
  return Array.isArray(v) ? String(v[0] ?? "") : String(v ?? "");
}

// --- NomorFlix payload decryption (AES-256-GCM) ---
// Bundle keyring (verified live 2026-12-21). The
// default key decrypted all probed endpoints; the
// kv-versioned keys are fallbacks selected by the
// x-enc-kv response header when present.
const SV_DEFAULT_KEY =
  "a888f761dbb626bb00bf47cedb3c34c3f60742dda425117db3fe8e65fda2c1a8";
const SV_KEYRING: Record<string, string> = {
  k261215fjh:
    "547747d064831b766f69cced4e61bef3e2e3d1c4f0cd8b72689e8b0bbcba0780",
  k2612085m8:
    "c530bc427abb772af835aff391461dc5778f5107bed13508782f9fe708bfe299",
};

async function gunzipBytes(bytes: number[]): Promise<number[]> {
  const g = globalThis as unknown as {
    DecompressionStream?: new (format: string) => unknown;
    Blob?: new (parts: unknown[]) => { stream(): unknown };
    Response?: new (body: unknown) => {
      arrayBuffer(): Promise<ArrayBuffer>;
    };
  };
  if (!g.DecompressionStream || !g.Blob || !g.Response) {
    throw new Error("NomorFlix: gzipped payload unsupported in this runtime");
  }
  const ds = new g.DecompressionStream("gzip") as {
    writable: WritableStream;
    readable: ReadableStream;
  };
  const blob = new g.Blob([new Uint8Array(bytes)]);
  const stream = (blob.stream() as ReadableStream).pipeThrough(
    ds as unknown as TransformStream,
  );
  const buf = await new g.Response(stream).arrayBuffer();
  return Array.from(new Uint8Array(buf));
}

async function decryptPayloadText(
  b64: string,
  kv: string,
  gzipped: boolean,
): Promise<string> {
  const payload = base64ToBytes(b64);
  if (payload.length <= 12 + 16) {
    throw new Error("NomorFlix: payload too short");
  }
  const candidates: string[] = [];
  const pushKey = (k?: string) => {
    if (k && !candidates.includes(k)) candidates.push(k);
  };
  if (kv && SV_KEYRING[kv]) pushKey(SV_KEYRING[kv]);
  pushKey(SV_DEFAULT_KEY);
  for (const k of Object.values(SV_KEYRING)) pushKey(k);

  let lastErr: unknown = null;
  for (const keyHex of candidates) {
    try {
      let pt = aesGcmDecrypt(keyHex, payload);
      if (gzipped) pt = await gunzipBytes(pt);
      const text = utf8Decode(pt);
      JSON.parse(text);
      return text;
    } catch (e) {
      lastErr = e;
    }
  }
  throw lastErr instanceof Error
    ? lastErr
    : new Error("NomorFlix: payload decrypt failed");
}

const B64_ALPHABET =
  "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";

function base64ToBytes(b64: string): number[] {
  const clean = b64
    .replace(/\s+/g, "")
    .replace(/-/g, "+")
    .replace(/_/g, "/");
  const out: number[] = [];
  let acc = 0;
  let bits = 0;
  for (const ch of clean) {
    if (ch === "=") break;
    const v = B64_ALPHABET.indexOf(ch);
    if (v < 0) continue;
    acc = (acc << 6) | v;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      out.push((acc >> bits) & 0xff);
      acc &= (1 << bits) - 1;
    }
  }
  return out;
}

function utf8Decode(bytes: number[]): string {
  let out = "";
  let i = 0;
  while (i < bytes.length) {
    const b = bytes[i];
    if (b < 0x80) {
      out += String.fromCharCode(b);
      i += 1;
    } else if (b >= 0xc2 && b < 0xe0 && i + 1 < bytes.length) {
      out += String.fromCharCode(
        ((b & 0x1f) << 6) | (bytes[i + 1] & 0x3f),
      );
      i += 2;
    } else if (b >= 0xe0 && b < 0xf0 && i + 2 < bytes.length) {
      out += String.fromCharCode(
        ((b & 0x0f) << 12) |
          ((bytes[i + 1] & 0x3f) << 6) |
          (bytes[i + 2] & 0x3f),
      );
      i += 3;
    } else if (b >= 0xf0 && b < 0xf5 && i + 3 < bytes.length) {
      let cp =
        ((b & 0x07) << 18) |
        ((bytes[i + 1] & 0x3f) << 12) |
        ((bytes[i + 2] & 0x3f) << 6) |
        (bytes[i + 3] & 0x3f);
      cp -= 0x10000;
      out += String.fromCharCode(
        0xd800 + (cp >> 10),
        0xdc00 + (cp & 0x3ff),
      );
      i += 4;
    } else {
      out += "\ufffd";
      i += 1;
    }
  }
  return out;
}

function gfMul(a: number, b: number): number {
  let r = 0;
  let aa = a;
  let bb = b;
  while (bb) {
    if (bb & 1) r ^= aa;
    const hi = aa & 0x80;
    aa = (aa << 1) & 0xff;
    if (hi) aa ^= 0x1b;
    bb >>= 1;
  }
  return r;
}

function gfPow(a: number, e: number): number {
  let r = 1;
  let aa = a;
  let ee = e;
  while (ee) {
    if (ee & 1) r = gfMul(r, aa);
    aa = gfMul(aa, aa);
    ee >>= 1;
  }
  return r;
}

function rotl8(x: number, n: number): number {
  return (((x << n) | (x >> (8 - n))) & 0xff) as number;
}

const AES_SBOX: number[] = (() => {
  const s = new Array<number>(256);
  for (let x = 0; x < 256; x++) {
    const inv = x === 0 ? 0 : gfPow(x, 254);
    s[x] =
      (inv ^
        rotl8(inv, 1) ^
        rotl8(inv, 2) ^
        rotl8(inv, 3) ^
        rotl8(inv, 4) ^
        0x63) &
      0xff;
  }
  return s;
})();

function hexToBytes(hex: string): number[] {
  const out: number[] = [];
  for (let i = 0; i + 1 < hex.length; i += 2) {
    out.push(parseInt(hex.slice(i, i + 2), 16));
  }
  return out;
}

function aes256ExpandKey(key: number[]): number[] {
  const w: number[] = [...key];
  const rcon = [0x01, 0x02, 0x04, 0x08, 0x10, 0x20, 0x40];
  let rconIdx = 0;
  let bytes = 32;
  const temp = new Array<number>(4);
  while (bytes < 240) {
    for (let i = 0; i < 4; i++) temp[i] = w[bytes - 4 + i];
    if (bytes % 32 === 0) {
      const t = temp[0];
      temp[0] = AES_SBOX[temp[1]] ^ rcon[rconIdx++];
      temp[1] = AES_SBOX[temp[2]];
      temp[2] = AES_SBOX[temp[3]];
      temp[3] = AES_SBOX[t];
    } else if (bytes % 32 === 16) {
      for (let i = 0; i < 4; i++) temp[i] = AES_SBOX[temp[i]];
    }
    for (let i = 0; i < 4; i++) {
      w[bytes] = (w[bytes - 32] ^ temp[i]) & 0xff;
      bytes++;
    }
  }
  return w;
}

function aesEncryptBlock(roundKeys: number[], block: number[]): number[] {
  const s = block.slice(0, 16);
  const addRoundKey = (round: number) => {
    for (let i = 0; i < 16; i++) s[i] ^= roundKeys[round * 16 + i];
  };
  const subBytes = () => {
    for (let i = 0; i < 16; i++) s[i] = AES_SBOX[s[i]];
  };
  const shiftRows = () => {
    const t = [...s];
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        s[r + 4 * c] = t[r + 4 * ((c + r) % 4)];
      }
    }
  };
  const mixColumns = () => {
    for (let c = 0; c < 4; c++) {
      const i = 4 * c;
      const a0 = s[i];
      const a1 = s[i + 1];
      const a2 = s[i + 2];
      const a3 = s[i + 3];
      s[i] = gfMul(a0, 2) ^ gfMul(a1, 3) ^ a2 ^ a3;
      s[i + 1] = a0 ^ gfMul(a1, 2) ^ gfMul(a2, 3) ^ a3;
      s[i + 2] = a0 ^ a1 ^ gfMul(a2, 2) ^ gfMul(a3, 3);
      s[i + 3] = gfMul(a0, 3) ^ a1 ^ a2 ^ gfMul(a3, 2);
    }
  };
  addRoundKey(0);
  for (let round = 1; round < 14; round++) {
    subBytes();
    shiftRows();
    mixColumns();
    addRoundKey(round);
  }
  subBytes();
  shiftRows();
  addRoundKey(14);
  return s;
}

// AES-256-GCM decryption (CTR mode only; the 16-byte
// auth tag suffix is skipped and key correctness is
// established by JSON validation in decryptPayloadText).
function aesGcmDecrypt(keyHex: string, payload: number[]): number[] {
  const roundKeys = aes256ExpandKey(hexToBytes(keyHex));
  const iv = payload.slice(0, 12);
  const ct = payload.slice(12, payload.length - 16);
  const out = new Array<number>(ct.length);
  const counter = [...iv, 0, 0, 0, 2]; // inc32(J0) is the first counter block
  for (let off = 0; off < ct.length; off += 16) {
    const ks = aesEncryptBlock(roundKeys, counter);
    const n = Math.min(16, ct.length - off);
    for (let i = 0; i < n; i++) out[off + i] = ct[off + i] ^ ks[i];
    counter[15] = (counter[15] + 1) & 0xff;
    if (counter[15] === 0) {
      counter[14] = (counter[14] + 1) & 0xff;
      if (counter[14] === 0) {
        counter[13] = (counter[13] + 1) & 0xff;
        if (counter[13] === 0) counter[12] = (counter[12] + 1) & 0xff;
      }
    }
  }
  return out;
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
  const m = link.match(/\/(?:watch\/)?(movie|tv)\/(\d+)(?:\/\d+\/\d+)?(?:[?#].*)?$/);
  if (!m) return null;
  return { type: m[1] as MediaType, id: m[2] };
}

export function postLink(
  base: string,
  kind: MediaType,
  id: number,
): string {
  return `${base}/${kind}/${id}`;
}

export function movieStreamLink(id: string): string {
  return `nomorflix:movie:${id}`;
}

export function episodeStreamLink(
  id: string,
  season: number,
  episode: number,
): string {
  return `nomorflix:tv:${id}:${season}:${episode}`;
}

export function parseStreamLink(
  link: string,
): { id: string; season?: number; episode?: number } | null {
  if (!link) return null;
  const m = link.match(/^nomorflix:(movie|tv):(\d+)(?::(\d+):(\d+))?$/);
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
  return `nomorflix:menu:${id}`;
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
