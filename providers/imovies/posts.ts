import { Post, ProviderContext } from "../types";
import {
  MediaType,
  apiGet,
  tmdbGet,
  getSiteBase,
  postLink,
  tmdbImage,
} from "./shared";

// iMovies catalog/search (verified live 2026-12-21):
// - Catalog shelves/genre/anime use TMDB direct
//   (the site proxy ignores `page` on list routes);
//   daily-broadcast genres filtered in-code on TV.
// - Detail/episodes/search use the site proxy.
// - Search uses proxy search?q=&type= (bare arrays,
//   movie+tv merged on page 1). Genre shelves filter
//   popular lists client-side (proxy ignores genres).
// Post links use /movie/{id} and /tv/{id}.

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




// TMDB-direct posts (catalog shelves/genre/anime):
// the site proxy ignores `page` on list routes
// (always returns page 1), so shelves use TMDB
// direct with the bundle key for proper paging.
async function tmdbDirectPosts(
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
    const data = await tmdbGet<TmdbListResponse>(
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

// Anime shelf: Animation TV from ja/ko/zh origins,
// filtered client-side from tv/popular pages.
async function animePosts(
  providerContext: ProviderContext,
  signal: AbortSignal | undefined,
  base: string,
  pageNum: number,
): Promise<Post[]> {
  const posts: Post[] = [];
  const seen = new Set<string>();
  const skip = (pageNum - 1) * 20;
  const target = skip + 20;
  for (let fetchPage = 1; fetchPage <= 8 && posts.length < target; fetchPage++) {
    const data = await apiGet<TmdbListResponse & { results?: (TmdbItem & { original_language?: string })[] }>(
      providerContext,
      signal,
      "tv/popular",
      { page: String(fetchPage) },
    );
    const items = Array.isArray(data?.results) ? data.results : [];
    if (items.length === 0) break;
    for (const item of items) {
      if (!Array.isArray(item.genre_ids) || !item.genre_ids.includes(16)) continue;
      if (!["ja", "ko", "zh"].includes(item.original_language ?? "")) continue;
      const post = tmdbToPost(item, base, "tv");
      if (!post || seen.has(post.link)) continue;
      seen.add(post.link);
      posts.push(post);
    }
  }
  return posts.slice(skip, skip + 20);
}

// Collect up to `skip + 20` posts of `kind` whose
// genre_ids include `genreId` by scanning popular
// pages (the proxy has no discover/genre endpoint).
async function genrePosts(
  providerContext: ProviderContext,
  signal: AbortSignal | undefined,
  base: string,
  kind: MediaType,
  genreId: number,
  excludeDaily: boolean,
  skip: number,
): Promise<Post[]> {
  const posts: Post[] = [];
  const seen = new Set<string>();
  const target = skip + 20;
  for (let fetchPage = 1; fetchPage <= 8 && posts.length < target; fetchPage++) {
    const data = await apiGet<TmdbListResponse>(
      providerContext,
      signal,
      `${kind}/popular`,
      { page: String(fetchPage) },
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
      return tmdbDirectPosts(
        providerContext, signal, base, "discover/movie",
        { with_genres: String(ids[0]), sort_by: "popularity.desc" },
        "movie", pageNum,
      );
    }
    return tmdbDirectPosts(
      providerContext, signal, base, "discover/tv",
      { with_genres: String(ids[1]), sort_by: "popularity.desc" },
      "tv", pageNum - 1, true,
    );
  }

  switch (section) {
    case "trending-movies":
      return tmdbDirectPosts(
        providerContext, signal, base, "trending/movie/day", {}, "movie", pageNum,
      );
    case "popular-movies":
      return tmdbDirectPosts(
        providerContext, signal, base, "movie/popular", {}, "movie", pageNum,
      );
    case "toprated-movies":
      return tmdbDirectPosts(
        providerContext, signal, base, "movie/top_rated", {}, "movie", pageNum,
      );
    case "new-movies":
      return tmdbDirectPosts(
        providerContext, signal, base, "movie/now_playing", {}, "movie", pageNum,
      );
    case "trending-tv":
      return tmdbDirectPosts(
        providerContext, signal, base, "trending/tv/day", {}, "tv", pageNum, true,
      );
    case "popular-tv":
      return tmdbDirectPosts(
        providerContext, signal, base, "tv/popular", {}, "tv", pageNum, true,
      );
    case "toprated-tv":
      return tmdbDirectPosts(
        providerContext, signal, base, "tv/top_rated", {}, "tv", pageNum, true,
      );
    case "anime":
      return tmdbDirectPosts(
        providerContext, signal, base, "discover/tv",
        {
          with_genres: "16",
          with_original_language: "ja|ko|zh",
          sort_by: "popularity.desc",
        },
        "tv", pageNum, true,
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
  // Proxy search: GET search?q=&type={movie|tv}&page=
  // returns a bare TMDB item array (verified live).
  const fetchKind = async (kind: MediaType): Promise<TmdbItem[]> => {
    try {
      const data = await apiGet<TmdbItem[]>(
        providerContext,
        signal,
        "search",
        { q: searchQuery, type: kind, page: String(pageNum) },
      );
      return Array.isArray(data) ? data : [];
    } catch {
      return [];
    }
  };
  const movieItems = await fetchKind("movie");
  const tvItems = pageNum === 1 ? await fetchKind("tv") : [];
  const posts: Post[] = [];
  const seen = new Set<string>();
  const tagged: { item: TmdbItem; kind: MediaType }[] = [
    ...movieItems.map((item) => ({ item, kind: "movie" as MediaType })),
    ...tvItems.map((item) => ({ item, kind: "tv" as MediaType })),
  ];
  for (const { item, kind: forcedKind } of tagged) {
    if (!item || typeof item.id !== "number" || !Number.isFinite(item.id)) {
      continue;
    }
    const kind: MediaType =
      item.media_type === "movie"
        ? "movie"
        : item.media_type === "tv"
          ? "tv"
          : forcedKind;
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
