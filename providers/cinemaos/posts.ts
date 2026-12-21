import { Post, ProviderContext } from "../types";
import {
  MediaType,
  apiGet,
  getSiteBase,
  postLink,
  tmdbImage,
} from "./shared";

// CinemaOS catalog/search (verified live 2026-12-21):
// - Everything goes through the site's action proxy
//   cinemaos.in/api/tmdb?requestID=... :
//   trendingMovie/trendingTv, popularMovie/
//   popularTv (sortBy), topRatedMovie/topRatedTv,
//   latestMovie/latestTv, filterMovie/filterTv
//   (genreKeywords=<tmdb genre id>, sortBy,
//   original_language, page), searchMulti
//   (query/page). Responses are bare TMDB lists
//   with genre_ids, so daily-broadcast genres are
//   filtered client-side on TV shelves.
// Post links use /movie/{id} and /tv/{id}.

interface TmdbItem {
  id?: number;
  title?: string;
  name?: string;
  poster_path?: string | null;
  genre_ids?: number[];
  media_type?: string;
  original_language?: string;
}

interface TmdbListResponse {
  results?: TmdbItem[];
}

const EXCLUDED_GENRE_IDS = [10763, 10764, 10766, 10767];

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

async function requestList(
  providerContext: ProviderContext,
  signal: AbortSignal | undefined,
  base: string,
  kind: MediaType,
  params: Record<string, string>,
  excludeDaily = false,
): Promise<Post[]> {
  const data = await apiGet<TmdbListResponse>(
    providerContext,
    signal,
    "tmdb",
    params,
  );
  const posts: Post[] = [];
  const seen = new Set<string>();
  for (const item of Array.isArray(data?.results) ? data.results : []) {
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
    // Page 1 = movies, page 2+ = TV (daily-filtered).
    if (pageNum < 2) {
      return requestList(providerContext, signal, base, "movie", {
        requestID: "filterMovie",
        genreKeywords: String(ids[0]),
        sortBy: "popularity.desc",
        page: "1",
      });
    }
    return requestList(
      providerContext, signal, base, "tv",
      {
        requestID: "filterTv",
        genreKeywords: String(ids[1]),
        sortBy: "popularity.desc",
        page: String(pageNum - 1),
      },
      true,
    );
  }

  switch (section) {
    case "trending-movies":
      return requestList(providerContext, signal, base, "movie", {
        requestID: "trendingMovie",
        page: String(pageNum),
      });
    case "popular-movies":
      return requestList(providerContext, signal, base, "movie", {
        requestID: "popularMovie",
        sortBy: "popularity.desc",
        page: String(pageNum + 1),
      });
    case "toprated-movies":
      return requestList(providerContext, signal, base, "movie", {
        requestID: "topRatedMovie",
        page: String(pageNum),
      });
    case "new-movies":
      return requestList(providerContext, signal, base, "movie", {
        requestID: "latestMovie",
        page: String(pageNum),
      });
    case "trending-tv":
      return requestList(
        providerContext, signal, base, "tv",
        { requestID: "trendingTv", page: String(pageNum) },
        true,
      );
    case "popular-tv":
      return requestList(
        providerContext, signal, base, "tv",
        {
          requestID: "popularTv",
          sortBy: "popularity.desc",
          page: String(pageNum + 1),
        },
        true,
      );
    case "toprated-tv":
      return requestList(
        providerContext, signal, base, "tv",
        { requestID: "topRatedTv", page: String(pageNum) },
        true,
      );
    case "anime":
      return requestList(
        providerContext, signal, base, "tv",
        {
          requestID: "filterTv",
          genreKeywords: "16",
          original_language: "ja",
          sortBy: "popularity.desc",
          page: String(pageNum),
        },
        true,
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
    "tmdb",
    { requestID: "searchMulti", query: searchQuery, page: String(pageNum) },
  );
  const posts: Post[] = [];
  const seen = new Set<string>();
  for (const item of Array.isArray(data?.results) ? data.results : []) {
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
    const post = tmdbToPost(item, base, kind);
    if (!post || seen.has(post.link)) continue;
    seen.add(post.link);
    posts.push(post);
  }
  return posts;
};
