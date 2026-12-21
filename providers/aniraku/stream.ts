import { SkipInterval, Stream, ProviderContext, TextTracks } from "../types";

// AniRaku provider — stream.ts
// Resolution via the AniRaku backend:
//   1) GET  {apiBase}/api/v1/servers?animeId=&episode=&lang=
//      -> [{ name, provider, lang, sources: [{ url, type, quality, subtitles }] }]
//      Every server becomes a Vega Stream (server picker in the app).
//   2) Fallback POST {apiBase}/api/v1/stream { animeId, episode, lang, quality }
//      -> { sources: [...] } (single fastest source)
// Source/subtitle URLs are usually relative `/api/v1/proxy?k=...` signed
// links; they are made absolute against the API base. The proxy serves
// the HLS master playlist and injects any upstream headers itself, so
// no extra headers are needed by the player.
// Subtitle formats vary per upstream server (mostly WebVTT, some ASS):
// the first subtitle of each server is sniffed and its tracks are only
// attached when the format is one Vega can render (VTT/SRT/TTML).
// Opening/ending skip intervals come from AniSkip when a MAL id is
// available in the link (see meta.ts / episodes.ts).

const DEFAULT_API_BASE = "https://api.aniraku.tech";
const QUALITY_BUCKETS = ["360", "480", "720", "1080", "2160"];

async function getSetting<T>(
  providerContext: ProviderContext,
  key: string,
  fallback: T,
): Promise<T> {
  try {
    const value = await providerContext.kvStore?.get<T>(key);
    return value === undefined || value === null || value === ""
      ? fallback
      : value;
  } catch (_e) {
    return fallback;
  }
}

async function getApiBase(providerContext: ProviderContext): Promise<string> {
  const override = await getSetting<string>(
    providerContext,
    "apiBaseUrl",
    "",
  );
  const trimmed = override.trim().replace(/\/+$/, "");
  return trimmed.startsWith("http://") || trimmed.startsWith("https://")
    ? trimmed
    : DEFAULT_API_BASE;
}

function toAbsolute(base: string, url: string): string {
  if (!url) return url;
  if (/^https?:\/\//i.test(url)) return url;
  return url.startsWith("/") ? `${base}${url}` : `${base}/${url}`;
}

interface ParsedLink {
  id: number;
  episode: number;
  lang?: string;
  malId: number;
}

function parseStreamLink(link: string): ParsedLink {
  const raw = (link || "").trim();

  const internal = raw.match(
    /^aniraku:(\d+)(?::(\d+))?(?::(sub|dub))?(?::(\d+))?$/,
  );
  if (internal) {
    return {
      id: parseInt(internal[1], 10),
      episode: internal[2] ? parseInt(internal[2], 10) : 1,
      lang: internal[3],
      malId: internal[4] ? parseInt(internal[4], 10) : 0,
    };
  }

  // https://www.aniraku.tech/watch/{id}/{slug}/{episode}
  const watch = raw.match(/\/watch\/(\d+)(?:\/[^/?#]*)?(?:\/(\d+))?/);
  if (watch) {
    return {
      id: parseInt(watch[1], 10),
      episode: watch[2] ? parseInt(watch[2], 10) : 1,
      malId: 0,
    };
  }

  // https://www.aniraku.tech/info/{id}/{slug}
  const info = raw.match(/\/info\/(\d+)/);
  if (info) return { id: parseInt(info[1], 10), episode: 1, malId: 0 };

  if (/^\d+$/.test(raw)) return { id: parseInt(raw, 10), episode: 1, malId: 0 };

  return { id: 0, episode: 1, malId: 0 };
}

interface RawSubtitle {
  url?: string;
  lang?: string;
  label?: string;
}

const LANGUAGE_NAMES: Record<string, string> = {
  en: "English",
  es: "Spanish",
  ja: "Japanese",
  zh: "Chinese",
  pt: "Portuguese",
  ru: "Russian",
  ar: "Arabic",
  ko: "Korean",
  fr: "French",
  de: "German",
  it: "Italian",
  th: "Thai",
  vi: "Vietnamese",
  id: "Indonesian",
  ms: "Malay",
  tl: "Filipino",
  hi: "Hindi",
  tr: "Turkish",
  cs: "Czech",
  da: "Danish",
  nl: "Dutch",
  fi: "Finnish",
  el: "Greek",
  he: "Hebrew",
  hu: "Hungarian",
  no: "Norwegian",
  pl: "Polish",
  ro: "Romanian",
  sv: "Swedish",
  uk: "Ukrainian",
  bg: "Bulgarian",
  hr: "Croatian",
  fa: "Persian",
  ur: "Urdu",
  bn: "Bengali",
  ta: "Tamil",
  te: "Telugu",
  sw: "Swahili",
};

// Upstream language codes are messy ("ch (inese (Simplified))", "sp", …).
function cleanLanguage(lang: string): string {
  const raw = (lang || "").trim().toLowerCase();
  const match = raw.match(/^([a-z]{2,3})\b/);
  const code = match ? match[1] : "";
  const canonical: Record<string, string> = {
    sp: "es",
    ch: "zh",
    fil: "tl",
  };
  if (canonical[code]) return canonical[code];
  if (LANGUAGE_NAMES[code]) return code;
  return "Unknown";
}

function toTextTracks(
  base: string,
  subtitles: RawSubtitle[] | undefined,
  type: TextTracks[number]["type"],
): TextTracks {
  const tracks: TextTracks = [];
  const seen = new Set<string>();
  for (const sub of subtitles || []) {
    const url = toAbsolute(base, String(sub?.url || ""));
    if (!url) continue;
    const label = String(sub?.label || "").trim();
    let language = cleanLanguage(String(sub?.lang || ""));
    // Many upstream tracks carry no usable (or flat-out wrong, e.g.
    // every track marked "en") language code but a usable label
    // ("Arabic", "Chinese (Simplified)", …) — derive from it and
    // prefer it when the label starts with a language name.
    if (label) {
      const firstWord = label.toLowerCase().match(/^[a-z]+/)?.[0] || "";
      const byName = Object.entries(LANGUAGE_NAMES).find(
        ([, name]) => name.toLowerCase() === firstWord,
      );
      if (byName) language = byName[0];
      else if (firstWord === "chinese") language = "zh";
      else if (firstWord === "spanish") language = "es";
    }
    const title =
      label ||
      LANGUAGE_NAMES[language] ||
      String(sub?.lang || "").trim() ||
      "Unknown";
    if (!label && language === "Unknown") continue;
    // Dedupe identical tracks and same language+label repeats (some
    // movie subtitle sets list dozens of indistinguishable English
    // tracks that would flood the player's subtitle picker).
    const key = `${url}|${language}`;
    const labelKey = `${language}|${title.toLowerCase()}`;
    if (seen.has(key) || seen.has(labelKey)) continue;
    seen.add(key);
    seen.add(labelKey);
    tracks.push({ title, language, type, uri: url });
  }
  return tracks;
}

function responseHead(data: any, max = 600): string {
  if (typeof data === "string") return data.slice(0, max);
  if (data && typeof ArrayBuffer !== "undefined" && data instanceof ArrayBuffer) {
    const bytes = new Uint8Array(data.slice(0, max));
    let out = "";
    for (let i = 0; i < bytes.length; i++) out += String.fromCharCode(bytes[i]);
    return out;
  }
  if (data && typeof data.toString === "function") {
    try {
      return data.toString("utf8").slice(0, max);
    } catch (_e) {
      return "";
    }
  }
  return "";
}

async function sniffSubtitleType(
  providerContext: ProviderContext,
  urls: string[],
): Promise<TextTracks[number]["type"] | null> {
  // Some servers' first subtitle track 404s through the proxy while
  // later tracks work, so try a few tracks before giving up. A track
  // that DOES respond decides the format for the whole set: ASS/SSA
  // subs (e.g. miruro's Aegisub tracks) cannot be rendered by Vega's
  // player, so the set is skipped rather than attached broken.
  for (const url of urls.slice(0, 5)) {
    let head = "";
    try {
      const res = await providerContext.axios.get(url, {
        headers: providerContext.commonHeaders,
        timeout: 15000,
      });
      head = responseHead(res?.data);
    } catch (_e) {
      continue; // try the next track
    }
    if (!head) continue;
    if (head.startsWith("WEBVTT")) return "text/vtt";
    if (head.includes("[Script Info]") || head.includes("ScriptType:")) {
      return null;
    }
    if (/^\d+\s*\n\d{1,2}:\d{2}:\d{2}/.test(head.trim())) {
      return "application/x-subrip";
    }
    if (/<tt(\s|>)|http:\/\/www\.w3\.org\/ns\/ttml/i.test(head)) {
      return "application/ttml+xml";
    }
    return null;
  }
  return null;
}

async function fetchSkipIntervals(
  providerContext: ProviderContext,
  malId: number,
  episode: number,
): Promise<SkipInterval[] | undefined> {
  if (!malId || malId <= 0) return undefined;
  try {
    const types = ["op", "ed", "mixed-op", "mixed-ed", "recap"]
      .map((t) => `types%5B%5D=${t}`)
      .join("&");
    const res = await providerContext.axios.get(
      `https://api.aniskip.com/v2/skip-times/${malId}/${episode}?episodeLength=0&${types}`,
      { headers: providerContext.commonHeaders, timeout: 15000 },
    );
    const raw = res?.data;
    const data = typeof raw === "string" ? JSON.parse(raw) : raw;
    const results: any[] = Array.isArray(data?.results) ? data.results : [];

    const pick = (...typesToPick: string[]): SkipInterval | undefined => {
      for (const wanted of typesToPick) {
        const hit = results.find((r) => r?.skipType === wanted);
        const from = Number(hit?.interval?.startTime);
        const to = Number(hit?.interval?.endTime);
        if (Number.isFinite(from) && Number.isFinite(to) && to > from) {
          return {
            title:
              wanted === "ed" || wanted === "mixed-ed"
                ? "Ending"
                : wanted === "recap"
                  ? "Recap"
                  : "Opening",
            from,
            to,
          };
        }
      }
      return undefined;
    };

    const intervals = [
      pick("op", "mixed-op"),
      pick("ed", "mixed-ed"),
      pick("recap"),
    ].filter(Boolean) as SkipInterval[];
    return intervals.length > 0 ? intervals : undefined;
  } catch (_e) {
    return undefined;
  }
}

interface RawSource {
  url?: string;
  type?: string;
  quality?: string;
  subtitles?: RawSubtitle[];
}

interface RawServer {
  name?: string;
  provider?: string;
  sources?: RawSource[];
}

export const getStream = async function ({
  link,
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
  const base = await getApiBase(providerContext);
  const parsed = parseStreamLink(link);
  if (!parsed.id) {
    throw new Error(
      `AniRaku: could not determine AniList id from link: ${link}`,
    );
  }
  const episode = Math.max(1, parsed.episode || 1);

  const langSetting = await getSetting<string>(
    providerContext,
    "preferredLang",
    "sub",
  );
  const lang =
    parsed.lang === "dub" || parsed.lang === "sub"
      ? parsed.lang
      : langSetting === "dub"
        ? "dub"
        : "sub";
  const includeSubtitles = await getSetting<boolean>(
    providerContext,
    "includeSubtitles",
    true,
  );
  const includeSkipTimes = await getSetting<boolean>(
    providerContext,
    "includeSkipTimes",
    true,
  );

  // 1) Full server pool.
  let servers: RawServer[] = [];
  try {
    const res = await providerContext.axios.get(`${base}/api/v1/servers`, {
      params: {
        animeId: String(parsed.id),
        episode: String(episode),
        lang,
      },
      signal,
      headers: providerContext.commonHeaders,
      timeout: 90000,
    });
    const raw = res?.data;
    const data = typeof raw === "string" ? JSON.parse(raw) : raw;
    if (Array.isArray(data)) servers = data;
  } catch (_e) {
    servers = [];
  }

  // 2) Fallback: single fastest source from /stream.
  if (servers.length === 0) {
    let res;
    try {
      res = await providerContext.axios.post(
        `${base}/api/v1/stream`,
        { animeId: parsed.id, episode, lang, quality: "auto" },
        {
          signal,
          headers: {
            ...(providerContext.commonHeaders || {}),
            "Content-Type": "application/json",
          },
          timeout: 60000,
        },
      );
    } catch (err: any) {
      throw new Error(
        `AniRaku: no streaming source found for anime ${parsed.id} episode ${episode} (${lang})` +
          (err?.message ? ` — ${err.message}` : ""),
      );
    }
    const raw = res?.data;
    const data = typeof raw === "string" ? JSON.parse(raw) : raw;
    const sources: RawSource[] = Array.isArray(data?.sources)
      ? data.sources
      : [];
    if (sources.length === 0) {
      throw new Error(
        `AniRaku: no streaming source found for anime ${parsed.id} episode ${episode} (${lang})`,
      );
    }
    servers = [{ name: "Aniraku", provider: "aniraku", sources }];
  }

  // Downloads prefer the same servers (the proxy serves the HLS
  // playlist either way); keep every server in both modes and let the
  // app/backend order decide — nothing stream-only is filtered out.
  void isDownload;

  const skip =
    includeSkipTimes && parsed.malId > 0
      ? await fetchSkipIntervals(providerContext, parsed.malId, episode)
      : undefined;

  // Sniff each server's first subtitle once, in parallel, to learn its
  // format (all tracks from one upstream share a format).
  const subtitleTypes = new Map<RawSource, TextTracks[number]["type"] | null>();
  if (includeSubtitles) {
    const sniffJobs: Promise<void>[] = [];
    for (const server of servers) {
      for (const source of server.sources || []) {
        const subUrls = (source.subtitles || [])
          .filter((s) => s?.url)
          .map((s) => toAbsolute(base, String(s.url)));
        if (subUrls.length === 0) continue;
        sniffJobs.push(
          sniffSubtitleType(providerContext, subUrls).then((t) => {
            subtitleTypes.set(source, t);
          }),
        );
      }
    }
    if (sniffJobs.length > 0) await Promise.allSettled(sniffJobs);
  }

  const serverCounts = new Map<string, number>();
  const streams: Stream[] = [];
  for (const server of servers) {
    const serverName =
      String(server.name || "").trim() ||
      String(server.provider || "").trim() ||
      "Aniraku";
    for (const source of server.sources || []) {
      const url = toAbsolute(base, String(source?.url || ""));
      if (!url) continue;

      const count = (serverCounts.get(serverName) || 0) + 1;
      serverCounts.set(serverName, count);

      const rawQuality = String(source.quality || "").replace(/p$/i, "");
      const quality = QUALITY_BUCKETS.includes(rawQuality)
        ? rawQuality
        : undefined;

      const stream: Stream = {
        server: count > 1 ? `${serverName} ${count}` : serverName,
        link: url,
        type:
          source.type === "hls" || !source.type ? "m3u8" : String(source.type),
        ...(quality ? { quality } : {}),
      };

      if (includeSubtitles) {
        const subType = subtitleTypes.get(source);
        if (subType) {
          const tracks = toTextTracks(base, source.subtitles, subType);
          if (tracks.length > 0) stream.subtitles = tracks;
        }
      }
      if (skip && skip.length > 0) {
        stream.skip = skip.map((s) => ({ ...s }));
      }
      streams.push(stream);
    }
  }

  if (streams.length === 0) {
    throw new Error(
      `AniRaku: no streaming source found for anime ${parsed.id} episode ${episode} (${lang})`,
    );
  }
  return streams;
};
