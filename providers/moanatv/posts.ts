import { Post, ProviderContext } from "../types";
import {
  MediaType,
  getSiteBase,
  postLink,
  proxyGet,
  tmdbImage,
} from "./shared";

// MoanaTV catalog/search via the site TMDB proxy
// (verified live 2026-12-21):
//   GET https://stream.lfmx.app/api/tmdb?path=/trending/movie/day
//   GET ...?path=/movie/popular|top_rated|now_playing
//   GET ...?path=/trending/tv/day, /tv/popular|top_rated
//   GET ...?path=/discover/movie|tv&with_genres=&sort_by=
//   GET ...?path=/search/multi&query=&include_adult=false
// Responses are standard TMDB payloads. Post links use the
// site's hashid watch routes. Daily-broadcast genres
// (News/Talk/Reality/Soap) are filtered in-code for TV rows.

interface TmdbItem {
  id?: number;
  title?: string;
  name?: string;
  poster_path?: string | null;
  genre_ids?: number[];
  media_type?: string;
}

interface TmdbListResponse {
  results?: TmdbItem[];
}

const EXCLUDED_GENRE_IDS = [10763, 10764, 10766, 10767];

// TMDB genre IDs per type (movie and TV lists differ). Slug -> [movie, tv].
const GENRE_IDS: Record<string, [number, number]> = {
  action: [28, 10759],
  adventure: [12, 10759],
  animation: [16, 16],
  comedy: [35, 35],
  crime: [80, 80],
  documentary: [99, 99],
  drama: [18, 18],
  family: [10751, 10751],
  fantasy: [14, 10765],
  history: [36, 36],
  horror: [27, 9648],
  kids: [10751, 10762],
  music: [10402, 10402],
  mystery: [9648, 9648],
  romance: [10749, 10749],
  "sci-fi": [878, 10765],
  thriller: [53, 53],
  war: [10752, 10752],
  western: [37, 37],
};

function toPost(item: TmdbItem, base: string, kind: MediaType): Post | null {
  if (!item || typeof item.id !== "number" || !Number.isFinite(item.id)) {
    return null;
  }
  const title = (item.title || item.name || "").trim();
  if (!title) return null;
  return {
    title,
    link: postLink(base, kind, item.id),
    image: tmdbImage(item.poster_path, "w500"),
  };
}

function appendPosts(
  target: Post[],
  seen: Set<string>,
  items: TmdbItem[],
  base: string,
  kind: MediaType,
  excludeDaily = false,
): void {
  for (const item of items) {
    if (
      excludeDaily &&
      Array.isArray(item.genre_ids) &&
      item.genre_ids.some((g) => EXCLUDED_GENRE_IDS.includes(g))
    ) {
      continue;
    }
    const post = toPost(item, base, kind);
    if (!post || seen.has(post.link)) continue;
    seen.add(post.link);
    target.push(post);
  }
}

// Fetch proxy pages until `target` posts are collected (used
// for the daily-filtered TV rows). Other rows stop after page one.
async function collectPosts(
  providerContext: ProviderContext,
  signal: AbortSignal | undefined,
  base: string,
  tmdbPath: string,
  params: Record<string, string>,
  kind: MediaType,
  startPage: number,
  opts?: { excludeDaily?: boolean; target?: number },
): Promise<Post[]> {
  const posts: Post[] = [];
  const seen = new Set<string>();
  const target = opts?.target ?? 20;
  let page = startPage;

  for (let attempt = 0; attempt < 3 && posts.length < target; attempt++) {
    const data = await proxyGet<TmdbListResponse>(
      providerContext,
      signal,
      tmdbPath,
      { ...params, page: String(page) },
    );
    const items = Array.isArray(data?.results) ? data.results : [];
    if (items.length === 0) break;
    appendPosts(posts, seen, items, base, kind, opts?.excludeDaily);
    if (!opts?.excludeDaily) break;
    page++;
  }
  return posts.slice(0, 20);
}

export const getPosts = async function ({
  filter,
  page,
  providerValue,
  signal,
  providerContext,
}: {
  filter: string;
  page: number;
  providerValue: string;
  signal: AbortSignal;
  providerContext: ProviderContext;
}): Promise<Post[]> {
  void providerValue;
  const base = await getSiteBase(providerContext);
  const segments = filter.split("/").filter(Boolean);
  const section = segments[segments.length - 1] ?? "";
  const isGenreFilter = segments[segments.length - 2] === "genre";

  const requestedPage =
    typeof page === "number" && Number.isFinite(page) && page >= 1
      ? Math.floor(page)
      : 1;
  const pageNum = Math.min(requestedPage, 500);

  if (isGenreFilter) {
    const ids = GENRE_IDS[section];
    if (!ids) return [];
    // Page 1 = movies, page 2+ = TV (same convention as other shelves).
    const isTv = pageNum >= 2;
    return collectPosts(
      providerContext,
      signal,
      base,
      isTv ? "/discover/tv" : "/discover/movie",
      {
        with_genres: String(ids[isTv ? 1 : 0]),
        sort_by: "popularity.desc",
      },
      isTv ? "tv" : "movie",
      isTv ? pageNum - 1 : pageNum,
      isTv ? { excludeDaily: true, target: 12 } : undefined,
    );
  }

  switch (section) {
    case "trending-movies":
      return collectPosts(
        providerContext, signal, base, "/trending/movie/day", {}, "movie", pageNum,
      );
    case "popular-movies":
      return collectPosts(
        providerContext, signal, base, "/movie/popular", {}, "movie", pageNum,
      );
    case "toprated-movies":
      return collectPosts(
        providerContext, signal, base, "/movie/top_rated", {}, "movie", pageNum,
      );
    case "new-movies":
      return collectPosts(
        providerContext, signal, base, "/movie/now_playing", {}, "movie", pageNum,
      );
    case "trending-tv":
      return collectPosts(
        providerContext, signal, base, "/trending/tv/day", {}, "tv", pageNum,
        { excludeDaily: true, target: 12 },
      );
    case "popular-tv":
      return collectPosts(
        providerContext, signal, base, "/tv/popular", {}, "tv", pageNum,
        { excludeDaily: true, target: 12 },
      );
    case "toprated-tv":
      return collectPosts(
        providerContext, signal, base, "/tv/top_rated", {}, "tv", pageNum,
        { excludeDaily: true, target: 12 },
      );
    case "anime":
      return collectPosts(
        providerContext,
        signal,
        base,
        "/discover/tv",
        { with_genres: "16", sort_by: "popularity.desc" },
        "tv",
        pageNum,
      );
    default:
      return [];
  }
};

export const getSearchPosts = async function ({
  searchQuery,
  page,
  providerValue,
  signal,
  providerContext,
}: {
  searchQuery: string;
  page: number;
  providerValue: string;
  signal: AbortSignal;
  providerContext: ProviderContext;
}): Promise<Post[]> {
  void providerValue;
  const base = await getSiteBase(providerContext);
  const pageNum =
    typeof page === "number" && Number.isFinite(page) && page >= 1
      ? Math.floor(page)
      : 1;
  const data = await proxyGet<TmdbListResponse>(
    providerContext,
    signal,
    "/search/multi",
    { query: searchQuery, include_adult: "false", page: String(pageNum) },
  );
  const posts: Post[] = [];
  const seen = new Set<string>();
  for (const item of data?.results ?? []) {
    if (!item || typeof item.id !== "number" || !Number.isFinite(item.id)) {
      continue;
    }
    const kind: MediaType | null =
      item.media_type === "movie" || item.media_type === "tv"
        ? item.media_type
        : null;
    if (!kind) continue;
    const post = toPost(item, base, kind);
    if (!post || seen.has(post.link)) continue;
    seen.add(post.link);
    posts.push(post);
  }
  return posts;
};
