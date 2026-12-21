import { Post, ProviderContext } from "../types";
import {
  MediaType,
  apiGet,
  getSiteBase,
  postLink,
} from "./shared";

// Cineruv catalog/search (verified live 2026-12-21):
// - Own media API at api.cineruv.website/api:
//   GET media/trending?type=&time=week&page=,
//   media/popular?type=&page=,
//   media/top-rated?type=&page=,
//   media/discover?type=&genre=<tmdb id>&page=
//     (anime=true for the anime shelf),
//   media/search?q=&page=.
//   Lite items: {id,title,type,posterUrl(full),
//   rating,releaseDate,genreIds}.
// - Daily-broadcast genres are filtered client-
//   side on TV shelves.
// Post links use /movie/{id} and /tv/{id}.

interface LiteItem {
  id?: number;
  type?: string;
  title?: string;
  posterUrl?: string;
  genreIds?: number[];
}

interface LiteListResponse {
  results?: LiteItem[];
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

function liteToPost(item: LiteItem, base: string, kind: MediaType): Post | null {
  if (!item || typeof item.id !== "number" || !Number.isFinite(item.id)) {
    return null;
  }
  const title = (item.title || "").trim();
  if (!title) return null;
  return {
    title,
    link: postLink(base, kind, item.id),
    image: item.posterUrl || "",
  };
}

async function mediaList(
  providerContext: ProviderContext,
  signal: AbortSignal | undefined,
  base: string,
  kind: MediaType,
  path: string,
  params: Record<string, string>,
  excludeDaily = false,
): Promise<Post[]> {
  const data = await apiGet<LiteListResponse>(
    providerContext,
    signal,
    path,
    params,
  );
  const posts: Post[] = [];
  const seen = new Set<string>();
  for (const item of Array.isArray(data?.results) ? data.results : []) {
    if (
      excludeDaily &&
      Array.isArray(item.genreIds) &&
      item.genreIds.some((g) => EXCLUDED_GENRE_IDS.includes(g))
    ) {
      continue;
    }
    const post = liteToPost(item, base, kind);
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
      return mediaList(providerContext, signal, base, "movie", "media/discover", {
        type: "movie",
        genre: String(ids[0]),
        page: "1",
      });
    }
    return mediaList(
      providerContext, signal, base, "tv", "media/discover",
      {
        type: "tv",
        genre: String(ids[1]),
        page: String(pageNum - 1),
      },
      true,
    );
  }

  switch (section) {
    case "trending-movies":
      return mediaList(providerContext, signal, base, "movie", "media/trending", {
        type: "movie",
        time: "week",
        page: String(pageNum),
      });
    case "popular-movies":
      return mediaList(providerContext, signal, base, "movie", "media/popular", {
        type: "movie",
        page: String(pageNum + 1),
      });
    case "toprated-movies":
      return mediaList(providerContext, signal, base, "movie", "media/top-rated", {
        type: "movie",
        page: String(pageNum),
      });
    case "new-movies":
      return mediaList(providerContext, signal, base, "movie", "media/discover", {
        type: "movie",
        page: String(pageNum + 2),
      });
    case "trending-tv":
      return mediaList(
        providerContext, signal, base, "tv", "media/trending",
        { type: "tv", time: "week", page: String(pageNum) },
        true,
      );
    case "popular-tv":
      return mediaList(
        providerContext, signal, base, "tv", "media/popular",
        { type: "tv", page: String(pageNum + 1) },
        true,
      );
    case "toprated-tv":
      return mediaList(
        providerContext, signal, base, "tv", "media/top-rated",
        { type: "tv", page: String(pageNum) },
        true,
      );
    case "anime":
      return mediaList(
        providerContext, signal, base, "tv", "media/discover",
        { anime: "true", type: "tv", page: String(pageNum) },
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
  const data = await apiGet<LiteListResponse>(
    providerContext,
    signal,
    "media/search",
    { q: searchQuery, page: String(pageNum) },
  );
  const posts: Post[] = [];
  const seen = new Set<string>();
  for (const item of Array.isArray(data?.results) ? data.results : []) {
    if (!item || typeof item.id !== "number" || !Number.isFinite(item.id)) {
      continue;
    }
    const kind: MediaType | null =
      item.type === "movie" ? "movie" : item.type === "tv" ? "tv" : null;
    if (!kind) continue;
    const post = liteToPost(item, base, kind);
    if (!post || seen.has(post.link)) continue;
    seen.add(post.link);
    posts.push(post);
  }
  return posts;
};
