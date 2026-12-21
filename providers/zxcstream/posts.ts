import { Post, ProviderContext } from "../types";
import {
  MediaType,
  apiGet,
  getSiteBase,
  postLink,
  tmdbImage,
} from "./shared";

// ZXCStream catalog/search (verified live 2026-12-21):
// - Everything goes through the site's keyless TMDB
//   proxy (zxcstream.st/api/tmdb), TMDB-shaped paths,
//   so daily-broadcast genres (News/Talk/Reality/Soap)
//   are filtered in-code on TV rows.
// - Search uses proxy search/multi (paged).
// Post links use /movie/{id} and /tv/{id}.

interface TmdbItem {
  id?: number;
  title?: string;
  name?: string;
  poster_path?: string | null;
  genre_ids?: number[];
  media_type?: string;  original_language?: string;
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

function tmdbToPost(item: TmdbItem, base: string, kind: MediaType): Post | null {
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

async function tmdbPosts(
  providerContext: ProviderContext,
  signal: AbortSignal | undefined,
  base: string,
  tmdbPath: string,
  params: Record<string, string>,
  kind: MediaType,
  startPage: number,
  excludeDaily = false,
): Promise<Post[]> {
  const posts: Post[] = [];
  const seen = new Set<string>();
  const target = excludeDaily ? 12 : 20;
  let page = startPage;

  for (let attempt = 0; attempt < 3 && posts.length < target; attempt++) {
    const data = await apiGet<TmdbListResponse>(
      providerContext,
      signal,
      tmdbPath,
      { ...params, page: String(page) },
    );
    const items = Array.isArray(data?.results) ? data.results : [];
    if (items.length === 0) break;
    for (const item of items) {
      if (
        excludeDaily &&
        Array.isArray(item.genre_ids) &&
        item.genre_ids.some((g) => EXCLUDED_GENRE_IDS.includes(g))
      ) {
        continue;
      }
      const post = tmdbToPost(item, base, kind);
      if (!post || seen.has(post.link)) continue;
      seen.add(post.link);
      posts.push(post);
    }
    if (!excludeDaily) break;
    page++;
  }
  return posts.slice(0, 20);
}


// Scan discover pages (popularity order) filtering
// by genre_ids — the proxy ignores with_genres.
async function genreScanPosts(
  providerContext: ProviderContext,
  signal: AbortSignal | undefined,
  base: string,
  kind: MediaType,
  genreId: number,
  excludeDaily: boolean,
  skip: number,
  requireJapanese = false,
): Promise<Post[]> {
  const posts: Post[] = [];
  const seen = new Set<string>();
  const target = skip + 20;
  for (let page = 1; page <= 8 && posts.length < target; page++) {
    const data = await apiGet<TmdbListResponse>(
      providerContext,
      signal,
      `discover/${kind}`,
      { sort_by: "popularity.desc", page: String(page) },
    );
    const items = Array.isArray(data?.results) ? data.results : [];
    if (items.length === 0) break;
    for (const item of items) {
      if (!Array.isArray(item.genre_ids) || !item.genre_ids.includes(genreId)) {
        continue;
      }
      if (
        excludeDaily &&
        item.genre_ids.some((g) => EXCLUDED_GENRE_IDS.includes(g))
      ) {
        continue;
      }
      if (requireJapanese && item.original_language !== "ja") continue;
      const post = tmdbToPost(item, base, kind);
      if (!post || seen.has(post.link)) continue;
      seen.add(post.link);
      posts.push(post);
    }
  }
  return posts.slice(skip, skip + 20);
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
      return genreScanPosts(
        providerContext, signal, base, "movie", ids[0], false, 0,
      );
    }
    return genreScanPosts(
      providerContext, signal, base, "tv", ids[1], true, (pageNum - 2) * 20,
    );
  }

  switch (section) {
    case "trending-movies":
      return tmdbPosts(
        providerContext, signal, base, "trending/movie/day", {}, "movie", pageNum,
      );
    case "popular-movies":
      return tmdbPosts(
        providerContext, signal, base, "discover/movie",
        { sort_by: "popularity.desc" }, "movie", pageNum + 1,
      );
    case "toprated-movies":
      return tmdbPosts(
        providerContext, signal, base, "discover/movie",
        { sort_by: "vote_average.desc", "vote_count.gte": "100" },
        "movie", pageNum,
      );
    case "new-movies":
      return tmdbPosts(
        providerContext, signal, base, "discover/movie",
        { sort_by: "release_date.desc" }, "movie", pageNum + 2,
      );
    case "trending-tv":
      return tmdbPosts(
        providerContext, signal, base, "trending/tv/day", {}, "tv", pageNum, true,
      );
    case "popular-tv":
      return tmdbPosts(
        providerContext, signal, base, "discover/tv",
        { sort_by: "popularity.desc" }, "tv", pageNum + 1, true,
      );
    case "toprated-tv":
      return tmdbPosts(
        providerContext, signal, base, "discover/tv",
        { sort_by: "vote_average.desc", "vote_count.gte": "100" },
        "tv", pageNum, true,
      );
    case "anime":
      return genreScanPosts(
        providerContext, signal, base, "tv", 16, true,
        (pageNum - 1) * 20, true,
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
  const data = await apiGet<TmdbListResponse>(
    providerContext,
    signal,
    "search/multi",
    { query: searchQuery, page: String(pageNum), include_adult: "false" },
  );
  const posts: Post[] = [];
  const seen = new Set<string>();
  for (const item of data?.results ?? []) {
    if (!item || typeof item.id !== "number" || !Number.isFinite(item.id)) {
      continue;
    }
    const kind: MediaType | null =
      item.media_type === "movie"
        ? "movie"
        : item.media_type === "tv"
          ? "tv"
          : item.title
            ? "movie"
            : item.name
              ? "tv"
              : null;
    if (!kind) continue;
    const title = (item.title || item.name || "").trim();
    if (!title) continue;
    const link = postLink(base, kind, item.id);
    if (seen.has(link)) continue;
    seen.add(link);
    posts.push({
      title,
      link,
      image: tmdbImage(item.poster_path, "w500"),
    });
  }
  return posts;
};
