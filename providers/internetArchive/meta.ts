import { Info, ProviderContext } from "../types";

// Internet Archive provider — meta.ts
// Fetches https://archive.org/metadata/{identifier} and turns the item's
// files into a Vega `linkList`. There is no episodes.ts: every playable
// file group is known up front, so all links are returned statically via
// `directLinks` (a single movie, movie parts, or episodes when file
// names contain SxxExx / Episode N patterns).
//
// IA derivative files for one title are the same film at several sizes
// (e.g. `Detour.mp4`, `Detour_512kb.mp4`), so files are grouped by a
// normalized name with quality/audio tokens removed. Each group becomes
// one directLink; stream.ts re-derives the group and returns every
// quality variant in it.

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

function extractIdentifier(link: string): string {
  const raw = (link || "").trim();
  if (!raw) return "";
  let candidate = raw;
  const detailsIdx = candidate.indexOf("/details/");
  const downloadIdx = candidate.indexOf("/download/");
  if (detailsIdx >= 0) candidate = candidate.slice(detailsIdx + "/details/".length);
  else if (downloadIdx >= 0)
    candidate = candidate.slice(downloadIdx + "/download/".length);
  else if (candidate.startsWith("ia:")) candidate = candidate.slice(3);
  candidate = candidate.split(/[?#]/)[0];
  candidate = candidate.split("/").filter(Boolean)[0] || "";
  try {
    candidate = decodeURIComponent(candidate);
  } catch (_e) {
    // Keep the raw segment if it is not valid percent-encoding.
  }
  return candidate.trim();
}

function toText(value: any): string {
  if (Array.isArray(value)) return value.map((v) => String(v)).join(", ");
  if (value === undefined || value === null) return "";
  return String(value);
}

function toList(value: any): string[] {
  if (Array.isArray(value)) return value.map((v) => String(v));
  const text = toText(value);
  return text ? text.split(/[,;]/).map((s) => s.trim()).filter(Boolean) : [];
}

function stripHtml(text: string): string {
  return text
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/<\/p>/gi, " ")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#0?39;|&apos;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/\s+/g, " ")
    .trim();
}

function extractImdbId(metadata: Record<string, any>): string {
  for (const key of Object.keys(metadata)) {
    const lower = key.toLowerCase();
    if (lower.includes("imdb") || lower.includes("external")) {
      const match = toText(metadata[key]).match(/tt\d{7,10}/);
      if (match) return match[0];
    }
  }
  return "";
}

function downloadUrl(base: string, identifier: string, fileName: string): string {
  const path = fileName
    .split("/")
    .map((segment) => encodeURIComponent(segment))
    .join("/");
  return `${base}/download/${encodeURIComponent(identifier)}/${path}`;
}

// --- Video file grouping (mirrored in stream.ts; the template builds
// --- each provider file as a standalone bundle, so helpers are
// --- duplicated per file rather than shared through an extra module) ---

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
  season?: number;
  episode?: number;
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

// Tokens that describe encoding/audio variants of the same title rather
// than a different part/episode of it.
const NOISE_TOKENS = new Set([
  "512kb", "360p", "480p", "720p", "1080p", "2160p", "240p", "4k",
  "h264", "x264", "h265", "hevc", "mpeg4", "mp4",
  "hd", "sd", "dvd5", "dvd9", "ipod", "iphone", "psp",
  "stereo", "surround", "ia",
]);

function parseEpisode(stem: string): { season?: number; episode?: number } {
  const lower = stem.toLowerCase();
  let match = lower.match(/s(\d{1,2})[^a-z0-9]*e(\d{1,3})/);
  if (match) return { season: parseInt(match[1], 10), episode: parseInt(match[2], 10) };
  match =
    lower.match(/season[^a-z0-9]*(\d{1,2})[^a-z0-9]*episode[^a-z0-9]*(\d{1,3})/) ||
    lower.match(/episode[^a-z0-9]*(\d{1,3})/) ||
    lower.match(/(?:^|[^a-z0-9])ep[^a-z0-9]*(\d{1,3})(?:[^a-z0-9]|$)/);
  if (match) return { episode: parseInt(match[1], 10) };
  return {};
}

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
        // Bare resolution numbers (1024, 2048, ...) describe a variant,
        // not a different part — small numbers (episode/part/year-ish
        // short titles) are kept.
        !(/^\d+$/.test(t) && parseInt(t, 10) >= 240),
    );
  return tokens.join(" ") || stem;
}

function compareBest(a: VideoFile, b: VideoFile): number {
  if (a.tier !== b.tier) return a.tier - b.tier;
  if ((b.height || 0) !== (a.height || 0)) return (b.height || 0) - (a.height || 0);
  return (b.size || 0) - (a.size || 0);
}

function buildGroups(files: IaFile[], excludeTrailers: boolean): VideoGroup[] {
  const videos: VideoFile[] = [];
  for (const file of files) {
    const name = file.name || "";
    if (name.includes(".thumbs/")) continue;
    const ext = (name.split(".").pop() || "").toLowerCase();
    if (!(ext in EXT_TIER)) continue;
    const size = Number(file.size) || 0;
    if (size > 0 && size < 10240) continue; // placeholder/test clips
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

  // Prefer the most playable tier available (mp4/webm/m4v first).
  const bestTier = Math.min(...videos.map((v) => v.tier));
  const playable = videos.filter((v) => v.tier === bestTier);

  const byKey = new Map<string, VideoGroup>();
  for (const file of playable) {
    const key = groupKey(file.name);
    const stem = (file.name.split("/").pop() || file.name).replace(/\.[^.]+$/, "");
    const ep = parseEpisode(stem);
    let group = byKey.get(key);
    if (!group) {
      group = { key, files: [], season: ep.season, episode: ep.episode, best: file };
      byKey.set(key, group);
    }
    group.files.push(file);
  }

  let groups = Array.from(byKey.values());
  for (const group of groups) {
    group.files.sort(compareBest);
    group.best = group.files[0];
  }

  if (excludeTrailers && groups.length > 1) {
    const filtered = groups.filter((g) => !/\btrailer\b|\bsample\b/.test(g.key));
    if (filtered.length > 0) groups = filtered;
  }

  groups.sort((a, b) => {
    const seasonDiff = (a.season ?? 0) - (b.season ?? 0);
    if (seasonDiff !== 0) return seasonDiff;
    const epDiff = (a.episode ?? 0) - (b.episode ?? 0);
    if (epDiff !== 0) return epDiff;
    return a.key.localeCompare(b.key, undefined, { numeric: true });
  });
  return groups;
}

function humanizeGroupTitle(group: VideoGroup, identifier: string): string {
  if (group.episode !== undefined) {
    return group.season !== undefined
      ? `S${group.season}E${group.episode}`
      : `Episode ${group.episode}`;
  }
  let title = (group.best.name.split("/").pop() || group.key)
    .replace(/\.[^.]+$/, "")
    .replace(identifier, "")
    .trim();
  for (const token of NOISE_TOKENS) {
    title = title.replace(new RegExp(`[-_. ]${token}([-_. ]|$)`, "gi"), "$1");
  }
  title = title
    .replace(/(\D)\d+p(?=\D|$)/gi, "$1")
    .replace(/[-_.]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^[^a-zA-Z0-9]+|[^a-zA-Z0-9]+$/g, "");
  // Drop trailing bare resolution numbers (e.g. "sintel 2048" -> "sintel").
  const withoutResolution = title.replace(/(\s+\d{3,4})+$/, "").trim();
  if (withoutResolution) title = withoutResolution;
  return title || group.key;
}

export const getMeta = async function ({
  link,
  providerContext,
}: {
  link: string;
  providerContext: ProviderContext;
}): Promise<Info> {
  const base = await getBaseUrl(providerContext);
  const identifier = extractIdentifier(link);
  if (!identifier) {
    throw new Error(
      `Internet Archive: could not determine item identifier from link: ${link}`,
    );
  }

  let excludeTrailers = true;
  try {
    const setting = await providerContext.kvStore?.get<boolean>("excludeTrailers");
    if (typeof setting === "boolean") excludeTrailers = setting;
  } catch (_e) {}

  const res = await providerContext.axios.get(
    `${base}/metadata/${encodeURIComponent(identifier)}`,
    { headers: providerContext.commonHeaders },
  );
  const raw = res?.data;
  const data = typeof raw === "string" ? JSON.parse(raw) : raw;
  const metadata: Record<string, any> = data?.metadata || {};
  const files: IaFile[] = data?.files || [];

  if (!metadata?.identifier && files.length === 0) {
    throw new Error(`Internet Archive: item not found: ${identifier}`);
  }

  const groups = buildGroups(files, excludeTrailers);
  if (groups.length === 0) {
    throw new Error(
      `Internet Archive: no playable video file found for item: ${identifier}`,
    );
  }

  const title =
    toText(metadata.title).trim() || humanizeTitleFallback(identifier);
  const year = toText(metadata.year) || (toText(metadata.date).match(/\d{4}/) || [""])[0];
  let synopsis = stripHtml(toText(metadata.description));
  if (!synopsis) {
    synopsis = `${title}${year ? ` (${year})` : ""} — streaming via the Internet Archive.`;
  }

  const tags = toList(metadata.subject).slice(0, 10);
  if (year && !tags.includes(year)) tags.unshift(year);

  const castSource = toText(metadata.director) || toText(metadata.creator);
  const cast = toList(castSource).slice(0, 5);

  const isSeries = groups.length > 1 && groups.some((g) => g.episode !== undefined);
  const directLinks = groups.map((group) => ({
    // For a single movie, label the play link with the real item title
    // rather than a cleaned file name (e.g. "DuckandC1951.ia.mp4").
    title: groups.length === 1 ? title : humanizeGroupTitle(group, identifier),
    link: downloadUrl(base, identifier, group.best.name),
    type: (isSeries ? "series" : "movie") as "movie" | "series",
  }));

  const bestQualityHeight = Math.max(...groups.map((g) => g.best.height || 0));

  return {
    title,
    synopsis,
    image: `${base}/services/img/${encodeURIComponent(identifier)}`,
    imdbId: extractImdbId(metadata),
    type: isSeries ? "series" : "movie",
    tags,
    cast,
    linkList: [
      {
        title: isSeries ? "Episodes" : groups.length > 1 ? "Parts" : "Movie",
        ...(bestQualityHeight > 0 ? { quality: `${bestQualityHeight}p` } : {}),
        directLinks,
      },
    ],
    webUrl: `${base}/details/${encodeURIComponent(identifier)}`,
  };
};

function humanizeTitleFallback(identifier: string): string {
  return identifier.replace(/[_-]+/g, " ").replace(/\s+/g, " ").trim();
}
