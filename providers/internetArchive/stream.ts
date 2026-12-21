import { Stream, ProviderContext, TextTracks } from "../types";

// Internet Archive provider — stream.ts
// `link` is normally a direct IA download URL produced by meta.ts, e.g.
//   https://archive.org/download/Detour/Detour.mp4
// The item metadata is re-fetched so every quality variant in the same
// file group (Detour.mp4, Detour_512kb.mp4, ...) can be returned as a
// separate stream, with any .srt/.vtt subtitles on the item attached.
// A bare identifier or a /details/ URL also works: the largest group is
// then used as the main feature.

const DEFAULT_BASE_URL = "https://archive.org";

async function getBaseUrl(providerContext: ProviderContext): Promise<string> {
  try {
    const override = await providerContext.kvStore?.get<string>(
      "baseUrlOverride",
    );
    const trimmed = (override || "").trim().replace(/\/+$/, "");
    if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
      return trimmed;
    }
  } catch (_e) {
    // kvStore is unavailable in the CLI test context — use the default.
  }
  return DEFAULT_BASE_URL;
}

async function getSetting<T>(
  providerContext: ProviderContext,
  key: string,
  fallback: T,
): Promise<T> {
  try {
    const value = await providerContext.kvStore?.get<T>(key);
    return value === undefined || value === null ? fallback : value;
  } catch (_e) {
    return fallback;
  }
}

function parseIaLink(link: string): { identifier: string; fileName?: string } {
  const raw = (link || "").trim();
  if (!raw) return { identifier: "" };

  const parseRemainder = (rest: string) => {
    const clean = rest.split(/[?#]/)[0];
    const segments = clean.split("/").filter(Boolean);
    if (segments.length === 0) return { identifier: "" };
    const decode = (s: string) => {
      try {
        return decodeURIComponent(s);
      } catch (_e) {
        return s;
      }
    };
    return {
      identifier: decode(segments[0]),
      fileName:
        segments.length > 1 ? segments.slice(1).map(decode).join("/") : undefined,
    };
  };

  const downloadIdx = raw.indexOf("/download/");
  if (downloadIdx >= 0) return parseRemainder(raw.slice(downloadIdx + "/download/".length));
  const detailsIdx = raw.indexOf("/details/");
  if (detailsIdx >= 0) return parseRemainder(raw.slice(detailsIdx + "/details/".length));
  if (raw.startsWith("ia:")) return parseRemainder(raw.slice(3));
  // Bare identifier (no slashes / no file extension).
  if (!raw.includes("/") && !raw.includes(".")) return { identifier: raw };
  return { identifier: "" };
}

function downloadUrl(base: string, identifier: string, fileName: string): string {
  const path = fileName
    .split("/")
    .map((segment) => encodeURIComponent(segment))
    .join("/");
  return `${base}/download/${encodeURIComponent(identifier)}/${path}`;
}

// --- Video file grouping (mirrored from meta.ts; see the note there) ---

interface IaFile {
  name: string;
  format?: string;
  height?: number;
  width?: number;
  size?: number;
}

interface VideoFile extends IaFile {
  ext: string;
  tier: number;
}

interface VideoGroup {
  key: string;
  files: VideoFile[];
  best: VideoFile;
}

const EXT_TIER: Record<string, number> = {
  mp4: 0,
  webm: 0,
  m4v: 0,
  mov: 1,
  mkv: 2,
  ogv: 3,
  mpg: 3,
  mpeg: 3,
  avi: 4,
  wmv: 4,
  flv: 4,
  "3gp": 4,
};

const NOISE_TOKENS = new Set([
  "512kb", "360p", "480p", "720p", "1080p", "2160p", "240p", "4k",
  "h264", "x264", "h265", "hevc", "mpeg4", "mp4",
  "hd", "sd", "dvd5", "dvd9", "ipod", "iphone", "psp",
  "stereo", "surround", "ia",
]);

function groupKey(fileName: string): string {
  const base = fileName.split("/").pop() || fileName;
  const stem = base.replace(/\.[^.]+$/, "").toLowerCase();
  const tokens = stem
    .split(/[^a-z0-9]+/)
    .filter(
      (t) =>
        t &&
        !NOISE_TOKENS.has(t) &&
        !/^\d+p$/.test(t) &&
        !(/^\d+$/.test(t) && parseInt(t, 10) >= 240),
    );
  return tokens.join(" ") || stem;
}

function compareBest(a: VideoFile, b: VideoFile): number {
  if (a.tier !== b.tier) return a.tier - b.tier;
  if ((b.height || 0) !== (a.height || 0)) return (b.height || 0) - (a.height || 0);
  return (b.size || 0) - (a.size || 0);
}

function buildGroups(files: IaFile[]): VideoGroup[] {
  const videos: VideoFile[] = [];
  for (const file of files) {
    const name = file.name || "";
    if (name.includes(".thumbs/")) continue;
    const ext = (name.split(".").pop() || "").toLowerCase();
    if (!(ext in EXT_TIER)) continue;
    const size = Number(file.size) || 0;
    if (size > 0 && size < 10240) continue;
    videos.push({
      name,
      format: file.format,
      height: Number(file.height) || undefined,
      width: Number(file.width) || undefined,
      size: size || undefined,
      ext,
      tier: EXT_TIER[ext],
    });
  }
  if (videos.length === 0) return [];

  const bestTier = Math.min(...videos.map((v) => v.tier));
  const playable = videos.filter((v) => v.tier === bestTier);

  const byKey = new Map<string, VideoGroup>();
  for (const file of playable) {
    const key = groupKey(file.name);
    let group = byKey.get(key);
    if (!group) {
      group = { key, files: [], best: file };
      byKey.set(key, group);
    }
    group.files.push(file);
  }

  const groups = Array.from(byKey.values());
  for (const group of groups) {
    group.files.sort(compareBest);
    group.best = group.files[0];
  }
  return groups;
}

// Vega's Stream quality is validated against these buckets (a raw
// height such as 240 or 872 is not accepted), so heights are mapped to
// the nearest bucket at or below them; very small files omit quality.
function qualityBucket(file: VideoFile): string | undefined {
  let height = file.height || 0;
  if (!height && file.width) {
    // Rough 16:9 fallback when IA does not report a height.
    height = Math.round(file.width * (9 / 16));
  }
  if (!height) {
    const match = (file.name || "").match(/(\d{3,4})p/i);
    if (match) height = parseInt(match[1], 10);
  }
  if (height >= 1700) return "2160";
  if (height >= 900) return "1080";
  if (height >= 600) return "720";
  if (height >= 400) return "480";
  if (height >= 270) return "360";
  return undefined;
}

function heightLabel(file: VideoFile): string {
  if (file.height) return `${file.height}p`;
  const bucket = qualityBucket(file);
  return bucket ? `${bucket}p` : file.ext.toUpperCase();
}

const LANGUAGE_NAMES: Record<string, string> = {
  en: "English",
  es: "Spanish",
  fr: "French",
  de: "German",
  it: "Italian",
  pt: "Portuguese",
  nl: "Dutch",
  ru: "Russian",
  ja: "Japanese",
  zh: "Chinese",
  ko: "Korean",
  ar: "Arabic",
  hi: "Hindi",
  tr: "Turkish",
  pl: "Polish",
  sv: "Swedish",
};

function subtitleLanguage(fileName: string): { title: string; language: string } {
  const lower = fileName.toLowerCase();
  for (const code of Object.keys(LANGUAGE_NAMES)) {
    if (
      new RegExp(`[._-]${code}[._-]`).test(lower) ||
      lower.includes(`.${LANGUAGE_NAMES[code].toLowerCase()}.`) ||
      lower.includes(`_${LANGUAGE_NAMES[code].toLowerCase()}_`)
    ) {
      return { title: LANGUAGE_NAMES[code], language: code };
    }
  }
  if (lower.includes(".asr.")) return { title: "ASR", language: "en" };
  return { title: "Unknown", language: "Unknown" };
}

function collectSubtitles(
  base: string,
  identifier: string,
  files: IaFile[],
): TextTracks {
  const tracks: TextTracks = [];
  for (const file of files) {
    const name = file.name || "";
    const lower = name.toLowerCase();
    let type: TextTracks[number]["type"] | undefined;
    if (lower.endsWith(".srt")) type = "application/x-subrip";
    else if (lower.endsWith(".vtt")) type = "text/vtt";
    if (!type) continue;
    const { title, language } = subtitleLanguage(name);
    tracks.push({
      title,
      language,
      type,
      uri: downloadUrl(base, identifier, name),
    });
  }
  return tracks;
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
  const base = await getBaseUrl(providerContext);
  const { identifier, fileName } = parseIaLink(link);
  if (!identifier) {
    throw new Error(
      `Internet Archive: could not determine item identifier from link: ${link}`,
    );
  }

  const preferredQuality = await getSetting<string>(
    providerContext,
    "preferredQuality",
    "auto",
  );
  const allowedResolutions = await getSetting<string[]>(
    providerContext,
    "allowedResolutions",
    ["2160", "1080", "720", "480", "360"],
  );
  const autoSubtitles = await getSetting<boolean>(
    providerContext,
    "autoSubtitles",
    true,
  );

  const res = await providerContext.axios.get(
    `${base}/metadata/${encodeURIComponent(identifier)}`,
    { signal, headers: providerContext.commonHeaders },
  );
  const raw = res?.data;
  const data = typeof raw === "string" ? JSON.parse(raw) : raw;
  const files: IaFile[] = data?.files || [];

  const groups = buildGroups(files);
  if (groups.length === 0) {
    throw new Error(
      `Internet Archive: no playable video file found for item: ${identifier}`,
    );
  }

  // Target group: exact file from meta.ts if present, else the group
  // with the same normalized key, else the largest group (main feature).
  let target: VideoGroup | undefined;
  if (fileName) {
    target =
      groups.find((g) => g.files.some((f) => f.name === fileName)) ||
      groups.find((g) => g.key === groupKey(fileName));
  }
  if (!target) {
    target = [...groups].sort(
      (a, b) => (b.best.size || 0) - (a.best.size || 0),
    )[0];
  }

  let variants = [...target.files];
  // Apply the user's allowed-resolutions setting, but never filter the
  // user down to zero streams (e.g. an item that only exists at 240p).
  if (Array.isArray(allowedResolutions) && allowedResolutions.length > 0) {
    const filtered = variants.filter((f) => {
      const bucket = qualityBucket(f);
      return bucket === undefined || allowedResolutions.includes(bucket);
    });
    if (filtered.length > 0) variants = filtered;
  }

  variants.sort((a, b) => {
    if (isDownload) {
      // Largest file first: the app uses the first stream for Quick
      // Download and lets the user pick alternatives in the dialog.
      if ((b.size || 0) !== (a.size || 0)) return (b.size || 0) - (a.size || 0);
      return (b.height || 0) - (a.height || 0);
    }
    if (preferredQuality && preferredQuality !== "auto") {
      const aMatch = qualityBucket(a) === preferredQuality ? 1 : 0;
      const bMatch = qualityBucket(b) === preferredQuality ? 1 : 0;
      if (aMatch !== bMatch) return bMatch - aMatch;
    }
    if ((b.height || 0) !== (a.height || 0)) return (b.height || 0) - (a.height || 0);
    return (b.size || 0) - (a.size || 0);
  });

  const subtitles = autoSubtitles ? collectSubtitles(base, identifier, files) : [];

  const serverCounts = new Map<string, number>();
  return variants.map((file) => {
    const label = `Internet Archive (${heightLabel(file)})`;
    const count = (serverCounts.get(label) || 0) + 1;
    serverCounts.set(label, count);
    const bucket = qualityBucket(file);
    const stream: Stream = {
      server: count > 1 ? `${label} ${count}` : label,
      link: downloadUrl(base, identifier, file.name),
      type: file.ext,
      ...(bucket ? { quality: bucket } : {}),
    };
    if (subtitles.length > 0) {
      stream.subtitles = subtitles.map((s) => ({ ...s }));
    }
    return stream;
  });
};
