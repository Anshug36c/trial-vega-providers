import { ProviderContext, Stream, TextTracks } from "../types";
import {
  DEFAULT_BASE,
  getApiBase,
  getBoolSetting,
  parseStreamLink,
} from "./shared";

// Spacedom stream resolution via the site's own direct API
// (verified live 2026-12-21):
//
//   GET https://api.spacedom.fun/api/direct/servers
//     -> { servers: [{ id, name, available, ... }] }
//        First-party names: Swift, Condor (standby), Plover
//        (redirect relay), Osprey (sendReferer), Shrike, Skua
//        (media relay), Finch, Petrel (media relay), Spacedom.
//   GET /direct/{server}/{movie|tv}/{tmdbId}[?season=&episode=]
//     -> { status: "ready", url?, playlistPath?, relay?,
//          relayOrigin?, playbackHeaders?, quality?, language?,
//          languages?, subtitles: [{ id, path, language, label }],
//          retryable }
//     -> { status: "unavailable", message } when the server
//        lacks the title; { status: "client", clientResolve }
//        when resolution must happen client-side (lumen-gate-v2
//        WASM seal, seeded-sources AES blob, embed-page scrape,
//        opaque-origin) — those gates are NOT driven here.
//
// Ready forms:
//   - `url`: direct signed HLS on a CDN. Relay servers wrap it
//     through the site proxy exactly like the web client:
//     {relayOrigin}/proxy?u={url}&h={base64url(headers)}
//     [&r=1 redirect | &d=1 manifest].
//   - `playlistPath`: relative to the API base; serves a
//     master playlist whose variant URLs are relative too
//     (e.g. Swift: 4k/1080p/720p/360p rungs on one endpoint).
//
// All available servers are tried in parallel; the first few
// ready results (in server-list order) are returned. Retryable
// failures get one retry. If no server is ready the call
// throws with the per-server outcomes.
//
// Links handled here are opaque strings built by meta/episodes:
//   spacedom:movie:{tmdbId}
//   spacedom:tv:{tmdbId}:{season}:{episode}

interface DirectServer {
  id?: string;
  name?: string;
  available?: boolean;
}

interface DirectSubtitle {
  id?: string;
  path?: string;
  file?: string;
  url?: string;
  language?: string;
  label?: string;
}

interface DirectResponse {
  server?: string;
  status?: string;
  streamType?: string;
  url?: string;
  playlistPath?: string;
  relay?: string;
  relayOrigin?: string;
  playbackHeaders?: Record<string, string>;
  quality?: number | string;
  language?: string;
  languages?: string[];
  subtitles?: DirectSubtitle[];
  message?: string;
  retryable?: boolean;
}

const FALLBACK_SERVERS = [
  "swift",
  "finch",
  "condor",
  "osprey",
  "shrike",
  "skua",
  "petrel",
  "plover",
  "spacedom",
];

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
  return cleaned
    ? cleaned.charAt(0).toUpperCase() + cleaned.slice(1)
    : "Unknown";
}

// base64url (no padding) of an ASCII string — mirrors the web
// client's Pn() helper used for the proxy `h` parameter.
function base64UrlEncodeAscii(input: string): string {
  const chars =
    "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  let out = "";
  for (let i = 0; i < input.length; i += 3) {
    const a = input.charCodeAt(i) & 0xff;
    const hasB = i + 1 < input.length;
    const hasC = i + 2 < input.length;
    const b = hasB ? input.charCodeAt(i + 1) & 0xff : 0;
    const c = hasC ? input.charCodeAt(i + 2) & 0xff : 0;
    out += chars[a >> 2];
    out += chars[((a & 3) << 4) | (b >> 4)];
    if (hasB) out += chars[((b & 15) << 2) | (c >> 6)];
    if (hasC) out += chars[c & 63];
  }
  return out.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function absoluteUrl(apiBase: string, value: string): string {
  if (/^https?:\/\//i.test(value)) return value;
  return value.startsWith("/")
    ? `${apiBase}${value}`
    : `${apiBase}/${value}`;
}

// Mirror the web client's proxy wrap for relay servers:
// {origin}/proxy?u={url}&h={base64url(headers)}[&r=1|&d=1]
function wrapRelayUrl(
  origin: string,
  url: string,
  relay: string,
  headers?: Record<string, string>,
): string {
  try {
    const u = new URL("/proxy", origin);
    u.searchParams.set("u", url);
    if (headers && Object.keys(headers).length > 0) {
      u.searchParams.set("h", base64UrlEncodeAscii(JSON.stringify(headers)));
    }
    if (relay === "redirect") u.searchParams.set("r", "1");
    else if (relay === "manifest") u.searchParams.set("d", "1");
    return u.href;
  } catch {
    return url;
  }
}

function mapSubtitles(
  apiBase: string,
  subs?: DirectSubtitle[],
): TextTracks | undefined {
  if (!Array.isArray(subs) || subs.length === 0) return undefined;
  const tracks: TextTracks = [];
  for (const s of subs) {
    const raw = s?.path || s?.file || s?.url || "";
    if (!raw || typeof raw !== "string") continue;
    const uri = absoluteUrl(apiBase, raw);
    const lang = normalizeLang(s?.language || s?.label);
    tracks.push({
      title: (s?.label || lang || "Subtitle").trim(),
      language: lang,
      type: /\.srt(?:[?#]|$)/i.test(uri)
        ? "application/x-subrip"
        : "text/vtt",
      uri,
    });
  }
  return tracks.length ? tracks : undefined;
}

function qualityTag(quality?: number | string): string | undefined {
  const n =
    typeof quality === "number"
      ? quality
      : typeof quality === "string"
        ? parseInt(quality.replace(/[^\d]/g, ""), 10)
        : NaN;
  if (!Number.isFinite(n) || n <= 0) return undefined;
  if (n >= 2160) return "2160";
  if (n >= 1080) return "1080";
  if (n >= 720) return "720";
  if (n >= 480) return "480";
  return "360";
}

async function fetchServers(
  providerContext: ProviderContext,
  apiBase: string,
): Promise<{ id: string; name: string }[]> {
  try {
    const { data } = await providerContext.axios.get<{
      servers?: DirectServer[];
    }>(`${apiBase}/direct/servers`, {
      headers: {
        ...providerContext.commonHeaders,
        Origin: DEFAULT_BASE,
        Referer: `${DEFAULT_BASE}/`,
        Accept: "application/json",
      },
      timeout: 15000,
    });
    const list = (Array.isArray(data?.servers) ? data.servers : [])
      .filter((s) => s && typeof s.id === "string" && s.id && s.available !== false)
      .map((s) => ({
        id: s.id as string,
        name:
          (typeof s.name === "string" && s.name) ||
          (s.id as string).charAt(0).toUpperCase() + (s.id as string).slice(1),
      }));
    if (list.length > 0) return list;
  } catch {
    // fall through to the hardcoded list
  }
  return FALLBACK_SERVERS.map((id) => ({
    id,
    name: id.charAt(0).toUpperCase() + id.slice(1),
  }));
}

async function fetchDirect(
  providerContext: ProviderContext,
  apiBase: string,
  serverId: string,
  kind: "movie" | "tv",
  tmdbId: string,
  season?: number,
  episode?: number,
): Promise<DirectResponse> {
  const params: Record<string, string> = {};
  if (kind === "tv") {
    params.season = String(season ?? 1);
    params.episode = String(episode ?? 1);
  }
  const query = new URLSearchParams(params).toString();
  const url = `${apiBase}/direct/${serverId}/${kind}/${tmdbId}${query ? `?${query}` : ""}`;
  const { data } = await providerContext.axios.get<DirectResponse>(url, {
    headers: {
      ...providerContext.commonHeaders,
      Origin: DEFAULT_BASE,
      Referer: `${DEFAULT_BASE}/`,
      Accept: "application/json",
    },
    timeout: 20000,
  });
  return data;
}

export const getStream = async function ({
  link,
  providerContext,
}: {
  link: string;
  providerContext: ProviderContext;
}): Promise<Stream[]> {
  const parsed = parseStreamLink(link);
  if (!parsed) {
    throw new Error(`Spacedom: unrecognized stream link "${link}"`);
  }
  const isTv =
    typeof parsed.season === "number" && typeof parsed.episode === "number";
  const kind: "movie" | "tv" = isTv ? "tv" : "movie";
  const targetLabel = isTv
    ? `series ${parsed.id} S${parsed.season}E${parsed.episode}`
    : `movie ${parsed.id}`;

  const apiBase = await getApiBase(providerContext);
  const includeSubs = await getBoolSetting(
    providerContext,
    "includeSubtitles",
    true,
  );
  const servers = await fetchServers(providerContext, apiBase);

  const notes: string[] = [];
  const streams: Stream[] = [];

  const results = await Promise.all(
    servers.map(async (server) => {
      try {
        let data = await fetchDirect(
          providerContext,
          apiBase,
          server.id,
          kind,
          parsed.id,
          parsed.season,
          parsed.episode,
        );
        if (
          data?.status !== "ready" &&
          data?.retryable &&
          !data?.url &&
          !data?.playlistPath
        ) {
          await new Promise((r) => setTimeout(r, 1000));
          data = await fetchDirect(
            providerContext,
            apiBase,
            server.id,
            kind,
            parsed.id,
            parsed.season,
            parsed.episode,
          );
        }
        return { server, data };
      } catch (e) {
        return {
          server,
          data: null as DirectResponse | null,
          error: e instanceof Error ? e.message : String(e),
        };
      }
    }),
  );

  for (const res of results) {
    const label = res.server.name;
    if (!res.data) {
      notes.push(`${label}: ${res.error || "request failed"}`);
      continue;
    }
    const data = res.data;
    if (data.status === "client") {
      notes.push(`${label}: client-gated`);
      continue;
    }
    if (data.status !== "ready" || (!data.url && !data.playlistPath)) {
      notes.push(
        `${label}: ${data.message || `status ${data.status || "unknown"}`}`,
      );
      continue;
    }

    let streamLink: string;
    let headers: Record<string, string> | undefined;
    if (data.playlistPath) {
      streamLink = absoluteUrl(apiBase, data.playlistPath);
    } else if (data.relay) {
      const origin = data.relayOrigin || "https://proxy.spacedom.fun";
      streamLink = wrapRelayUrl(
        origin,
        data.url as string,
        data.relay,
        data.playbackHeaders,
      );
    } else {
      streamLink = data.url as string;
      if (data.playbackHeaders && Object.keys(data.playbackHeaders).length) {
        headers = { ...data.playbackHeaders };
      }
    }

    const subtitles = includeSubs
      ? mapSubtitles(apiBase, data.subtitles)
      : undefined;
    const q = qualityTag(data.quality);

    streams.push({
      server: label,
      link: streamLink,
      type: "hls",
      ...(q ? { quality: q } : {}),
      tags: ["HLS"],
      ...(headers ? { headers } : {}),
      ...(subtitles ? { subtitles } : {}),
    });
    if (streams.length >= 4) break;
  }

  if (streams.length === 0) {
    throw new Error(
      `Spacedom: no streaming source found for ${targetLabel}` +
        (notes.length ? ` (${notes.join("; ")})` : ""),
    );
  }
  return streams;
};
