import { Post, ProviderContext } from "../types";
import {
  MediaType,
  apiGet,
  getSiteBase,
  postLink,
  tmdbImage,
} from "./shared";

// BingeBang catalog/search via the site API
// (https://bingebang.sx/api; verified live 2026-12-21):
// list endpoints (page 1) + discover endpoints (genre shelves
// and rows beyond page 1). Results carry genre_ids, so
// daily-broadcast genres (News/Talk/Reality/Soap) are filtered
// in-code for TV rows.

interface TmdbItem {
  id?: number;
  title?: string;
  name?: string;
  media_type?: string;
  poster_path?: string | null;
  genre_ids?: number[];
  vote_count?: number;
  url?: string | null;
}

interface TmdbListResponse {
  results?: TmdbItem[];
  page?: number;
  total_pages?: number;
}

// TMDB genres for daily News bulletins, Talk shows, Reality
// variety strips and long-running Soap operas — no sources on the
// streaming backends (verified across the ArrowTV-family
// providers), so exclude them from TV rows.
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

function itemKind(item: TmdbItem, fallbackType?: MediaType): MediaType | null {
  if (item.media_type === "movie" || item.media_type === "tv") {
    return item.media_type;
  }
  return fallbackType ?? null;
}

function toPost(item: TmdbItem, base: string, fallbackType?: MediaType): Post | null {
  if (!item || typeof item.id !== "number" || !Number.isFinite(item.id)) {
    return null;
  }
  const kind = itemKind(item, fallbackType);
  if (!kind) return null;
  const title = (item.title || item.name || "").trim();
  if (!title) return null;
  return {
    title,
    link: postLink(base, kind, item.id, item.url),
    image: tmdbImage(item.poster_path, "w342"),
  };
}

function appendPosts(
  target: Post[],
  seen: Set<string>,
  items: TmdbItem[],
  base: string,
  fallbackType?: MediaType,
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
    const post = toPost(item, base, fallbackType);
    if (!post || seen.has(post.link)) continue;
    seen.add(post.link);
    target.push(post);
  }
}

// Fetch TMDB list pages until `target` posts are collected (used
// for the daily-filtered rows). Unfiltered rows stop after page one.
async function collectTmdbPosts(
  providerContext: ProviderContext,
  signal: AbortSignal | undefined,
  base: string,
  path: string,
  params: Record<string, string>,
  fallbackType?: MediaType,
  opts?: { excludeDaily?: boolean; target?: number },
): Promise<Post[]> {
  const posts: Post[] = [];
  const seen = new Set<string>();
  const target = opts?.target ?? 20;
  let page = parseInt(params.page || "1", 10);
  if (!Number.isFinite(page) || page < 1) page = 1;

  for (let attempt = 0; attempt < 3 && posts.length < target; attempt++) {
    const data = await apiGet<TmdbListResponse>(providerContext, signal, path, {
      ...params,
      page: String(page),
    });
    const items = Array.isArray(data?.results) ? data.results : [];
    if (items.length === 0) break;
    appendPosts(posts, seen, items, base, fallbackType, opts?.excludeDaily);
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
    const type: MediaType = isTv ? "tv" : "movie";
    return collectTmdbPosts(
      providerContext,
      signal,
      base,
      isTv ? "discover/tv" : "discover/movie",
      {
        genres: String(ids[isTv ? 1 : 0]),
        sort: "popularity.desc",
        page: String(isTv ? pageNum - 1 : pageNum),
      },
      type,
      isTv ? { excludeDaily: true, target: 12 } : undefined,
    );
  }

  switch (section) {
    case "trending-movies":
      return pageNum === 1
        ? collectTmdbPosts(providerContext, signal, base, "list/trending_movie_week", { limit: "48" }, "movie")
        : collectTmdbPosts(providerContext, signal, base, "discover/movie", { sort: "popularity.desc", page: String(pageNum) }, "movie");
    case "trending-tv":
      return pageNum === 1
        ? collectTmdbPosts(providerContext, signal, base, "list/trending_tv_week", { limit: "48" }, "tv", { excludeDaily: true, target: 12 })
        : collectTmdbPosts(providerContext, signal, base, "discover/tv", { sort: "popularity.desc", page: String(pageNum) }, "tv", { excludeDaily: true, target: 12 });
    case "popular-movies":
      return pageNum === 1
        ? collectTmdbPosts(providerContext, signal, base, "list/movie_popular", { limit: "48" }, "movie")
        : collectTmdbPosts(providerContext, signal, base, "discover/movie", { sort: "popularity.desc", page: String(pageNum) }, "movie");
    case "toprated-movies":
      return pageNum === 1
        ? collectTmdbPosts(providerContext, signal, base, "list/movie_top_rated", { limit: "48" }, "movie")
        : collectTmdbPosts(providerContext, signal, base, "discover/movie", { sort: "vote_average.desc", page: String(pageNum) }, "movie");
    case "now-playing":
      return pageNum === 1
        ? collectTmdbPosts(providerContext, signal, base, "list/movie_now_playing", { limit: "48" }, "movie")
        : collectTmdbPosts(providerContext, signal, base, "discover/movie", { sort: "date.desc", page: String(pageNum) }, "movie");
    case "new-movies":
      return collectTmdbPosts(providerContext, signal, base, "discover/movie", { sort: "date_found", page: String(pageNum) }, "movie");
    case "popular-tv":
      return pageNum === 1
        ? collectTmdbPosts(providerContext, signal, base, "list/tv_popular", { limit: "48" }, "tv", { excludeDaily: true, target: 12 })
        : collectTmdbPosts(providerContext, signal, base, "discover/tv", { sort: "popularity.desc", page: String(pageNum) }, "tv", { excludeDaily: true, target: 12 });
    case "toprated-tv":
      return pageNum === 1
        ? collectTmdbPosts(providerContext, signal, base, "list/tv_top_rated", { limit: "48" }, "tv", { excludeDaily: true, target: 12 })
        : collectTmdbPosts(providerContext, signal, base, "discover/tv", { sort: "vote_average.desc", page: String(pageNum) }, "tv", { excludeDaily: true, target: 12 });
    case "on-the-air":
      return pageNum === 1
        ? collectTmdbPosts(providerContext, signal, base, "list/tv_on_the_air", { limit: "48" }, "tv", { excludeDaily: true, target: 12 })
        : collectTmdbPosts(providerContext, signal, base, "discover/tv", { sort: "popularity.desc", page: String(pageNum) }, "tv", { excludeDaily: true, target: 12 });
    case "new-tv":
      // NOTE: discover/tv sort=date_found returns episode-level
      // items (recently added episodes), not shows — use
      // date.desc (newest shows) here instead.
      return collectTmdbPosts(providerContext, signal, base, "discover/tv", { sort: "date.desc", page: String(pageNum) }, "tv", { excludeDaily: true, target: 12 });
    case "anime":
      return collectTmdbPosts(providerContext, signal, base, "discover/tv", { genres: "16", sort: "popularity.desc", page: String(pageNum) }, "tv");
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
  const data = await apiGet<TmdbListResponse>(
    providerContext,
    signal,
    "search/multi",
    {
      query: searchQuery,
      page: String(pageNum),
      include_adult: "false",
    },
    { search: true },
  );
  const posts: Post[] = [];
  appendPosts(posts, new Set<string>(), data?.results ?? [], base);
  return posts.filter((post) => /bbid=\d+/.test(post.link) || /\/(movie|tv)\/\d+/.test(post.link));
};
