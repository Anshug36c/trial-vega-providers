import { ProviderContext, Stream, TextTracks } from "../types";
import { getBoolSetting, parseStreamLink } from "./shared";

// Fprime stream resolution (verified live 2026-12-21).
//
// Primary source is the site's own "Astra" resolver, copied from
// the Fprime Watch bundle (function kf/Cf):
//   GET https://serverone.insidethisplaceiswarm.cc/astra
//       ?tmdbId={id}&type={movie|tv}[&seasonId=&episodeId=]
//   -> {sources:{Astra:{url:<payload>}}}
// The payload is either a plain URL or an AES-256-GCM encrypted
// URL with an "as_" prefix (hex: 12-byte IV || ciphertext ||
// 16-byte tag; key published in the bundle). decryptAstraPayload
// below implements the CTR half of AES-GCM in plain JS (the tag
// is not needed to recover the plaintext; the result is checked
// to be an https .m3u8 URL before use).
//
// Fallbacks are the public Cinezo-family backends by TMDB id
// (identical verified implementation to the 7Movies/Catflix
// providers):
//   Jennifer -> https://punkflix.net/{movie/{id}|tv/{id}/{s}/{e}}.json
//               browser UA + Cinezo embed referer; JSON
//               stream.hls on media.punkflix.net, quality,
//               audio[], subtitles[] (VTT).
//   Zendaya  -> https://proxy.yenime.net/{movie|tv}?id=&mode=json
//               &sources=zendaya&hevc=1
//               EMPTY User-Agent + Cinezo referer; signed DASH
//               source.url. Skipped for downloads.
//
// PunkFlix/Yenime rate-limit shared IPs in bursts (429/403), so
// those JSON GETs retry once after 1.5s on a 429.
//
// Links handled here are opaque strings built by meta/episodes:
//   fprime:movie:{tmdbId}
//   fprime:tv:{tmdbId}:{season}:{episode}

const CINEZO_REFERER_MOVIE = "https://player.cinezo.live/embed/movie/";
const CINEZO_REFERER_TV = "https://player.cinezo.live/embed/tv/";

interface JenniferResponse {
  title?: string;
  quality?: { resolution?: string };
  stream?: { hls?: string; original?: string; remux?: string | null };
  audio?: { language?: string; title?: string; default?: boolean }[];
  subtitles?: { language?: string; title?: string; url?: string }[];
}

interface YenimeResponse {
  source?: { source?: string; label?: string; url?: string; type?: string };
}

function isTvTarget(t: { season?: number; episode?: number }): boolean {
  return typeof t.season === "number" && typeof t.episode === "number";
}

function cinezoReferer(t: { id: string; season?: number; episode?: number }): string {
  return isTvTarget(t)
    ? `${CINEZO_REFERER_TV}${t.id}/${t.season}/${t.episode}`
    : `${CINEZO_REFERER_MOVIE}${t.id}`;
}

function resolutionToTag(resolution?: string): string | undefined {
  const m = (resolution ?? "").match(/(\d{3,4})\s*x\s*(\d{3,4})/);
  if (!m) return undefined;
  const h = parseInt(m[2], 10);
  if (h >= 2160) return "2160";
  if (h >= 1080) return "1080";
  if (h >= 720) return "720";
  if (h >= 480) return "480";
  return "360";
}

const LANG_NAMES: Record<string, string> = {
  eng: "English", en: "English", english: "English",
  hin: "Hindi", hi: "Hindi", hindi: "Hindi",
  ara: "Arabic", ar: "Arabic", arabic: "Arabic",
  spa: "Spanish", es: "Spanish", spanish: "Spanish",
  fra: "French", fre: "French", fr: "French", french: "French",
  ger: "German", deu: "German", de: "German", german: "German",
  ita: "Italian", it: "Italian", italian: "Italian",
  por: "Portuguese", pt: "Portuguese", portuguese: "Portuguese",
  rus: "Russian", ru: "Russian", russian: "Russian",
  jpn: "Japanese", ja: "Japanese", japanese: "Japanese",
  kor: "Korean", ko: "Korean", korean: "Korean",
  zho: "Chinese", chi: "Chinese", zh: "Chinese", chinese: "Chinese",
  tur: "Turkish", tr: "Turkish", turkish: "Turkish",
  nld: "Dutch", nl: "Dutch", dutch: "Dutch",
  pol: "Polish", pl: "Polish", polish: "Polish",
  urd: "Urdu", ur: "Urdu", urdu: "Urdu",
  ben: "Bengali", bn: "Bengali", bengali: "Bengali",
  tam: "Tamil", ta: "Tamil", tamil: "Tamil",
  tel: "Telugu", te: "Telugu", telugu: "Telugu",
  kan: "Kannada", kn: "Kannada", kannada: "Kannada",
  mal: "Malayalam", ml: "Malayalam", malayalam: "Malayalam",
  ind: "Indonesian", id: "Indonesian", indonesian: "Indonesian",
  und: "Unknown",
};

function normalizeLang(raw?: string): string {
  if (!raw) return "Unknown";
  const key = raw.trim().toLowerCase();
  if (!key) return "Unknown";
  if (LANG_NAMES[key]) return LANG_NAMES[key];
  const stripped = key.replace(/[\d_\-]+$/g, "").replace(/[-_].*$/, "");
  if (LANG_NAMES[stripped]) return LANG_NAMES[stripped];
  const cleaned = raw.trim().replace(/\d+$/, "");
  return cleaned ? cleaned.charAt(0).toUpperCase() + cleaned.slice(1) : "Unknown";
}

function browserHeaders(
  providerContext: ProviderContext,
  referer: string,
): Record<string, string> {
  return {
    ...providerContext.commonHeaders,
    Referer: referer,
  };
}

function emptyUaHeaders(referer: string): Record<string, string> {
  return {
    "User-Agent": "",
    Referer: referer,
    Accept: "application/json",
  };
}

// PunkFlix (429 plain-text "too many requests") rate-limits shared
// IPs in bursts. On a 429, wait briefly and retry once. Other
// failures propagate immediately (404 = title not indexed).
async function getJsonWith429Retry<T>(
  providerContext: ProviderContext,
  signal: AbortSignal | undefined,
  url: string,
  headers: Record<string, string>,
): Promise<T> {
  const attempt = () =>
    providerContext.axios.get<T>(url, { headers, signal, timeout: 30000 });
  try {
    return (await attempt()).data;
  } catch (e) {
    const status = (e as { response?: { status?: number } })?.response
      ?.status;
    if (status !== 429) throw e;
    await new Promise((resolve) => setTimeout(resolve, 1500));
    return (await attempt()).data;
  }
}

async function fetchJennifer(
  providerContext: ProviderContext,
  signal: AbortSignal | undefined,
  t: { id: string; season?: number; episode?: number },
  includeSubtitles: boolean,
): Promise<Stream | null> {
  const url = isTvTarget(t)
    ? `https://punkflix.net/tv/${t.id}/${t.season}/${t.episode}.json`
    : `https://punkflix.net/movie/${t.id}.json`;
  const data = await getJsonWith429Retry<JenniferResponse>(
    providerContext,
    signal,
    url,
    {
      ...browserHeaders(providerContext, cinezoReferer(t)),
      Accept: "application/json",
    },
  );
  const hlsUrl = data?.stream?.hls || data?.stream?.original;
  if (!hlsUrl || typeof hlsUrl !== "string") return null;
  if (!/\.m3u8(\?|$)/.test(hlsUrl)) return null;

  const tag = resolutionToTag(data?.quality?.resolution);
  const audioLangs = Array.isArray(data?.audio)
    ? data.audio
        .map((a) => normalizeLang(a?.language))
        .filter((v, i, arr) => v && v !== "Unknown" && arr.indexOf(v) === i)
    : [];

  let subtitles: TextTracks | undefined;
  if (includeSubtitles && Array.isArray(data?.subtitles)) {
    const tracks: TextTracks = [];
    const seen = new Set<string>();
    for (const s of data.subtitles) {
      const uri = s?.url;
      if (!uri || typeof uri !== "string") continue;
      const language = normalizeLang(s.language || s.title);
      const dedupe = `${language}|${uri}`;
      if (seen.has(dedupe)) continue;
      seen.add(dedupe);
      tracks.push({
        title: s.title || language,
        language,
        type: "text/vtt",
        uri,
      });
    }
    if (tracks.length) subtitles = tracks;
  }

  return {
    server: "Jennifer",
    link: hlsUrl,
    type: "hls",
    ...(tag ? { quality: tag } : {}),
    tags: [
      ...(tag ? [`${tag}p`] : []),
      ...audioLangs.map((l) => `${l} audio`),
    ],
    ...(subtitles ? { subtitles } : {}),
    // media.punkflix.net requires the browser UA + Cinezo referer
    // at playback time (verified live).
    headers: browserHeaders(providerContext, cinezoReferer(t)),
  };
}

async function fetchZendaya(
  providerContext: ProviderContext,
  signal: AbortSignal | undefined,
  t: { id: string; season?: number; episode?: number },
): Promise<Stream | null> {
  const url = isTvTarget(t)
    ? `https://proxy.yenime.net/tv?id=${t.id}&season=${t.season}&episode=${t.episode}&mode=json&sources=zendaya&hevc=1`
    : `https://proxy.yenime.net/movie?id=${t.id}&mode=json&sources=zendaya&hevc=1`;
  const data = await getJsonWith429Retry<YenimeResponse>(
    providerContext,
    signal,
    url,
    emptyUaHeaders(cinezoReferer(t)),
  );
  const manifestUrl = data?.source?.url;
  if (!manifestUrl || typeof manifestUrl !== "string") return null;
  return {
    server: "Zendaya",
    link: manifestUrl,
    type: "dash",
    tags: ["DASH"],
    // proxy.yenime.net 403s the browser UA — playback must send the
    // empty UA + Cinezo referer (verified live).
    headers: emptyUaHeaders(cinezoReferer(t)),
  };
}


// ----- Astra (site primary source) -----

const ASTRA_BASE = "https://serverone.insidethisplaceiswarm.cc/astra";
const ASTRA_KEY_HEX =
  "cc668a8304b57864709efdfc0051a619e146c0c8b486f190a06d1c1cf96af698";

interface AstraResponse {
  sources?: { Astra?: { url?: string } };
}

function hexToBytes(hex: string): Uint8Array {
  const out = new Uint8Array(Math.floor(hex.length / 2));
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(hex.substr(i * 2, 2), 16);
  }
  return out;
}

const AES_SBOX = new Uint8Array([
  0x63,0x7c,0x77,0x7b,0xf2,0x6b,0x6f,0xc5,0x30,0x01,0x67,0x2b,0xfe,0xd7,0xab,0x76,
  0xca,0x82,0xc9,0x7d,0xfa,0x59,0x47,0xf0,0xad,0xd4,0xa2,0xaf,0x9c,0xa4,0x72,0xc0,
  0xb7,0xfd,0x93,0x26,0x36,0x3f,0xf7,0xcc,0x34,0xa5,0xe5,0xf1,0x71,0xd8,0x31,0x15,
  0x04,0xc7,0x23,0xc3,0x18,0x96,0x05,0x9a,0x07,0x12,0x80,0xe2,0xeb,0x27,0xb2,0x75,
  0x09,0x83,0x2c,0x1a,0x1b,0x6e,0x5a,0xa0,0x52,0x3b,0xd6,0xb3,0x29,0xe3,0x2f,0x84,
  0x53,0xd1,0x00,0xed,0x20,0xfc,0xb1,0x5b,0x6a,0xcb,0xbe,0x39,0x4a,0x4c,0x58,0xcf,
  0xd0,0xef,0xaa,0xfb,0x43,0x4d,0x33,0x85,0x45,0xf9,0x02,0x7f,0x50,0x3c,0x9f,0xa8,
  0x51,0xa3,0x40,0x8f,0x92,0x9d,0x38,0xf5,0xbc,0xb6,0xda,0x21,0x10,0xff,0xf3,0xd2,
  0xcd,0x0c,0x13,0xec,0x5f,0x97,0x44,0x17,0xc4,0xa7,0x7e,0x3d,0x64,0x5d,0x19,0x73,
  0x60,0x81,0x4f,0xdc,0x22,0x2a,0x90,0x88,0x46,0xee,0xb8,0x14,0xde,0x5e,0x0b,0xdb,
  0xe0,0x32,0x3a,0x0a,0x49,0x06,0x24,0x5c,0xc2,0xd3,0xac,0x62,0x91,0x95,0xe4,0x79,
  0xe7,0xc8,0x37,0x6d,0x8d,0xd5,0x4e,0xa9,0x6c,0x56,0xf4,0xea,0x65,0x7a,0xae,0x08,
  0xba,0x78,0x25,0x2e,0x1c,0xa6,0xb4,0xc6,0xe8,0xdd,0x74,0x1f,0x4b,0xbd,0x8b,0x8a,
  0x70,0x3e,0xb5,0x66,0x48,0x03,0xf6,0x0e,0x61,0x35,0x57,0xb9,0x86,0xc1,0x1d,0x9e,
  0xe1,0xf8,0x98,0x11,0x69,0xd9,0x8e,0x94,0x9b,0x1e,0x87,0xe9,0xce,0x55,0x28,0xdf,
  0x8c,0xa1,0x89,0x0d,0xbf,0xe6,0x42,0x68,0x41,0x99,0x2d,0x0f,0xb0,0x54,0xbb,0x16,
]);
const AES_RCON = [0x01,0x02,0x04,0x08,0x10,0x20,0x40,0x80,0x1b,0x36];

function aesExpandKey(key: Uint8Array): Uint8Array {
  const w = new Uint8Array(240);
  w.set(key.subarray(0, 32));
  for (let i = 8; i < 60; i++) {
    const o = i * 4;
    let t0 = w[o - 4], t1 = w[o - 3], t2 = w[o - 2], t3 = w[o - 1];
    if (i % 8 === 0) {
      const r0 = AES_SBOX[t1] ^ AES_RCON[i / 8 - 1];
      const r1 = AES_SBOX[t2];
      const r2 = AES_SBOX[t3];
      const r3 = AES_SBOX[t0];
      t0 = r0; t1 = r1; t2 = r2; t3 = r3;
    } else if (i % 8 === 4) {
      t0 = AES_SBOX[t0]; t1 = AES_SBOX[t1]; t2 = AES_SBOX[t2]; t3 = AES_SBOX[t3];
    }
    w[o] = w[o - 32] ^ t0;
    w[o + 1] = w[o - 31] ^ t1;
    w[o + 2] = w[o - 30] ^ t2;
    w[o + 3] = w[o - 29] ^ t3;
  }
  return w;
}

function aesEncryptBlock(block: Uint8Array, expanded: Uint8Array): Uint8Array {
  const s = new Uint8Array(16);
  s.set(block.subarray(0, 16));
  const xtime = (a: number): number => (((a << 1) ^ (a & 0x80 ? 0x1b : 0)) & 0xff);
  const mul = (a: number, b: number): number => {
    let r = 0;
    let x = a;
    let y = b;
    while (y > 0) {
      if (y & 1) r ^= x;
      x = xtime(x);
      y >>= 1;
    }
    return r;
  };
  const addRoundKey = (round: number): void => {
    const off = round * 16;
    for (let i = 0; i < 16; i++) s[i] ^= expanded[off + i];
  };
  const subShift = (): void => {
    for (let i = 0; i < 16; i++) s[i] = AES_SBOX[s[i]];
    const t = new Uint8Array(s);
    for (let r = 1; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        s[r + 4 * c] = t[r + 4 * ((c + r) % 4)];
      }
    }
  };
  addRoundKey(0);
  for (let round = 1; round < 14; round++) {
    subShift();
    // MixColumns
    for (let c = 0; c < 4; c++) {
      const o = 4 * c;
      const a0 = s[o], a1 = s[o + 1], a2 = s[o + 2], a3 = s[o + 3];
      s[o] = mul(a0, 2) ^ mul(a1, 3) ^ a2 ^ a3;
      s[o + 1] = a0 ^ mul(a1, 2) ^ mul(a2, 3) ^ a3;
      s[o + 2] = a0 ^ a1 ^ mul(a2, 2) ^ mul(a3, 3);
      s[o + 3] = mul(a0, 3) ^ a1 ^ a2 ^ mul(a3, 2);
    }
    addRoundKey(round);
  }
  subShift();
  addRoundKey(14);
  return s;
}

function decryptAstraPayload(payload: string): string {
  if (!payload.startsWith("as_")) return payload;
  const bytes = hexToBytes(payload.slice(3));
  if (bytes.length < 28) throw new Error("Astra payload too short");
  const nonce = bytes.subarray(0, 12);
  const ciphertext = bytes.subarray(12, bytes.length - 16);
  const expanded = aesExpandKey(hexToBytes(ASTRA_KEY_HEX));
  const counter = new Uint8Array(16);
  counter.set(nonce, 0);
  counter[15] = 2;
  const out = new Uint8Array(ciphertext.length);
  for (let off = 0; off < ciphertext.length; off += 16) {
    const keystream = aesEncryptBlock(counter, expanded);
    const n = Math.min(16, ciphertext.length - off);
    for (let i = 0; i < n; i++) out[off + i] = ciphertext[off + i] ^ keystream[i];
    // Increment the 32-bit counter suffix.
    let carry = 1;
    for (let i = 15; i >= 12 && carry; i--) {
      const v = counter[i] + carry;
      counter[i] = v & 0xff;
      carry = v > 0xff ? 1 : 0;
    }
  }
  let text = "";
  for (let i = 0; i < out.length; i++) text += String.fromCharCode(out[i]);
  return text;
}

async function fetchAstra(
  providerContext: ProviderContext,
  signal: AbortSignal | undefined,
  t: { id: string; season?: number; episode?: number },
): Promise<Stream | null> {
  const params = new URLSearchParams({
    tmdbId: t.id,
    type: isTvTarget(t) ? "tv" : "movie",
  });
  if (isTvTarget(t)) {
    params.set("seasonId", String(t.season ?? 1));
    params.set("episodeId", String(t.episode ?? 1));
  }
  const { data } = await providerContext.axios.get<AstraResponse>(
    `${ASTRA_BASE}?${params.toString()}`,
    {
      headers: {
        ...providerContext.commonHeaders,
        Referer: "https://fprime.at/",
        Accept: "application/json",
      },
      signal,
      timeout: 30000,
    },
  );
  const payload = data?.sources?.Astra?.url;
  if (!payload || typeof payload !== "string") return null;
  const url = decryptAstraPayload(payload);
  if (!/^https?:\/\//.test(url) || !/\.m3u8($|[?#])/.test(url)) return null;
  return {
    server: "Astra",
    link: url,
    type: "hls",
    tags: ["HLS"],
    headers: {
      ...providerContext.commonHeaders,
      Referer: "https://fprime.at/",
    },
  };
}

export const getStream = async function ({
  link,
  type,
  signal,
  providerContext,
  isDownload,
}: {
  link: string;
  type: string;
  signal?: AbortSignal;
  providerContext: ProviderContext;
  isDownload?: boolean;
}): Promise<Stream[]> {
  void type;
  const target = parseStreamLink(link);
  if (!target) {
    throw new Error(`Fprime: unrecognized stream link "${link}"`);
  }

  const includeSubtitles = await getBoolSetting(
    providerContext,
    "includeSubtitles",
    true,
  );

  const streams: Stream[] = [];
  const errors: string[] = [];

  // Astra (site primary source) — encrypted HLS URL from the
  // site's own resolver backend.
  try {
    const astra = await fetchAstra(providerContext, signal, target);
    if (astra) streams.push(astra);
    else errors.push("Astra: no source in response");
  } catch (e) {
    errors.push(`Astra: ${(e as Error)?.message ?? "unknown error"}`);
  }

  // Jennifer (PunkFlix HLS) — fallback streaming source.
  try {
    const jennifer = await fetchJennifer(
      providerContext,
      signal,
      target,
      includeSubtitles,
    );
    if (jennifer) streams.push(jennifer);
    else errors.push("Jennifer: no HLS stream in response");
  } catch (e) {
    errors.push(`Jennifer: ${(e as Error)?.message ?? "unknown error"}`);
  }

  // Zendaya (Yenime DASH) — secondary streaming source (skipped
  // for downloads).
  if (!isDownload) {
    try {
      const zendaya = await fetchZendaya(providerContext, signal, target);
      if (zendaya) streams.push(zendaya);
      else errors.push("Zendaya: no manifest URL in response");
    } catch (e) {
      errors.push(`Zendaya: ${(e as Error)?.message ?? "unknown error"}`);
    }
  }

  if (streams.length === 0) {
    const detail = errors.length ? ` (${errors.join("; ")})` : "";
    throw new Error(
      `Fprime: no streaming source found for ${
        isTvTarget(target)
          ? `series ${target.id} S${target.season}E${target.episode}`
          : `movie ${target.id}`
      }${detail}`,
    );
  }
  return streams;
};
