import { Post, ProviderContext } from "../types";
import {
  MediaType,
  apiGet,
  getSiteBase,
  postLink,
  tmdbImage,
} from "./shared";

// Reeflix catalog/search (verified live 2026-12-21)
// via the site's own content API on reeflix.st:
// - trending: GET /content/content/trending?type=&period=day&page=&limit=
// - browse:   GET /content/content/{movies|tv|anime}?sort=&page=&limit=&genre=&search=
// - now playing: GET /content/content/now-playing (bare array)
// Items carry tmdbId + title/name + posterPath (TMDB
// poster paths) + genreIds. TV daily-broadcast genres
// (News/Talk/Reality/Soap) are filtered in-code.
// Post links use /movies/{id} and /shows/{id}.

interface ReeflixItem {
  tmdbId?: number;
  title?: string;
  name?: string;
  posterPath?: string | null;
  genreIds?: number[];
}

interface ListResponse {
  results?: ReeflixItem[];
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

function toPost(item: ReeflixItem, base: string, kind: MediaType): Post | null {
  if (!item || typeof item.tmdbId !== "number" || !Number.isFinite(item.tmdbId)) {
    return null;
  }
  const title = (item.title || item.name || "").trim();
  if (!title) return null;
  return {
    title,
    link: postLink(base, kind, item.tmdbId),
    image: tmdbImage(item.posterPath, "w500"),
  };
}

function isDaily(item: ReeflixItem): boolean {
  return (
    Array.isArray(item.genreIds) &&
    item.genreIds.some((g) => EXCLUDED_GENRE_IDS.includes(g))
  );
}

async function listPosts(
  providerContext: ProviderContext,
  signal: AbortSignal | undefined,
  base: string,
  path: string,
  params: Record<string, string>,
  kind: MediaType,
  excludeDaily = false,
): Promise<Post[]> {
  const posts: Post[] = [];
  const seen = new Set<string>();
  const target = excludeDaily ? 12 : 20;
  let page = Number(params.page ?? "1") || 1;

  for (let attempt = 0; attempt < 3 && posts.length < target; attempt++) {
    const data = await apiGet<ListResponse>(
      providerContext,
      signal,
      path,
      { ...params, page: String(page) },
    );
    const items = Array.isArray(data?.results) ? data.results : [];
    if (items.length === 0) break;
    for (const item of items) {
      if (excludeDaily && isDaily(item)) continue;
      const post = toPost(item, base, kind);
      if (!post || seen.has(post.link)) continue;
      seen.add(post.link);
      posts.push(post);
    }
    if (!excludeDaily) break;
    page++;
  }
  return posts.slice(0, 20);
}

function browseParams(
  pageNum: number,
  extra: Record<string, string> = {},
): Record<string, string> {
  return { sort: "popularity", page: String(pageNum), limit: "20", ...extra };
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
    // Page 1 = movies, page 2+ = TV (daily-filtered).
    if (pageNum < 2) {
      return listPosts(
        providerContext, signal, base, "movies",
        browseParams(pageNum, { genre: String(ids[0]) }),
        "movie",
      );
    }
    return listPosts(
      providerContext, signal, base, "tv",
      browseParams(pageNum - 1, { genre: String(ids[1]) }),
      "tv", true,
    );
  }

  switch (section) {
    case "trending-movies":
      return listPosts(
        providerContext, signal, base, "trending",
        { type: "movie", period: "day", page: String(pageNum), limit: "20" },
        "movie",
      );
    case "popular-movies":
      return listPosts(
        providerContext, signal, base, "movies",
        browseParams(pageNum), "movie",
      );
    case "toprated-movies":
      return listPosts(
        providerContext, signal, base, "movies",
        browseParams(pageNum, { sort: "acclaimed" }), "movie",
      );
    case "new-movies": {
      const data = await apiGet<ListResponse | ReeflixItem[]>(
        providerContext, signal, "now-playing", {},
      );
      const items = Array.isArray(data) ? data : data?.results ?? [];
      const posts: Post[] = [];
      const seen = new Set<string>();
      for (const item of items) {
        const post = toPost(item, base, "movie");
        if (!post || seen.has(post.link)) continue;
        seen.add(post.link);
        posts.push(post);
      }
      return posts.slice(0, 20);
    }
    case "trending-tv":
      return listPosts(
        providerContext, signal, base, "trending",
        { type: "tv", period: "day", page: String(pageNum), limit: "20" },
        "tv", true,
      );
    case "popular-tv":
      return listPosts(
        providerContext, signal, base, "tv",
        browseParams(pageNum), "tv", true,
      );
    case "toprated-tv":
      return listPosts(
        providerContext, signal, base, "tv",
        browseParams(pageNum, { sort: "acclaimed" }), "tv", true,
      );
    case "anime":
      return listPosts(
        providerContext, signal, base, "anime",
        browseParams(pageNum), "tv",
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
  const pageNum =
    typeof page === "number" && Number.isFinite(page) && page >= 1
      ? Math.floor(page)
      : 1;
  const base = await getSiteBase(providerContext);
  const params = browseParams(pageNum, { search: searchQuery });
  const [movies, shows] = await Promise.all([
    listPosts(providerContext, signal, base, "movies", params, "movie"),
    listPosts(providerContext, signal, base, "tv", params, "tv", true),
  ]);
  const posts: Post[] = [];
  const seen = new Set<string>();
  for (const post of [...movies, ...shows]) {
    if (seen.has(post.link)) continue;
    seen.add(post.link);
    posts.push(post);
  }
  return posts;
};
