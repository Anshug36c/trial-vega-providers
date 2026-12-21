import { Post, ProviderContext } from "../types";
import {
  MediaType,
  apiGet,
  getSiteBase,
  postLink,
  tmdbImage,
} from "./shared";

// Rivo catalog/search (verified live 2026-12-21):
// - Keyless API at rivo.st/api:
//   GET discover/{movie|tv}?page= -> {page,results:[lite]}
//     (sort/genre params ignored; lite items carry
//     genreIds and TMDB poster paths),
//   GET search?q=&page= -> {media:[lite]}.
// - Genre/anime shelves scan discover pages
//   filtering by genreIds; daily-broadcast genres
//   are filtered in-code on TV rows.
// Post links use /movie/{id} and /tv/{id}.

interface LiteItem {
  id?: number;
  type?: string;
  title?: string;
  poster?: string;
  genreIds?: number[];
}

interface DiscoverResponse {
  results?: LiteItem[];
}

interface SearchResponse {
  media?: LiteItem[];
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
    image: tmdbImage(item.poster, "w500"),
  };
}

async function discoverPage(
  providerContext: ProviderContext,
  signal: AbortSignal | undefined,
  kind: MediaType,
  page: number,
): Promise<LiteItem[]> {
  const data = await apiGet<DiscoverResponse>(
    providerContext,
    signal,
    `discover/${kind}`,
    { page: String(page) },
  );
  return Array.isArray(data?.results) ? data.results : [];
}

async function discoverPosts(
  providerContext: ProviderContext,
  signal: AbortSignal | undefined,
  base: string,
  kind: MediaType,
  startPage: number,
  excludeDaily = false,
): Promise<Post[]> {
  const posts: Post[] = [];
  const seen = new Set<string>();
  const target = excludeDaily ? 12 : 20;
  let page = startPage;
  for (let attempt = 0; attempt < 3 && posts.length < target; attempt++) {
    const items = await discoverPage(providerContext, signal, kind, page);
    if (items.length === 0) break;
    for (const item of items) {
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
    if (!excludeDaily) break;
    page++;
  }
  return posts.slice(0, 20);
}

async function genreScanPosts(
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
  for (let page = 1; page <= 8 && posts.length < target; page++) {
    const items = await discoverPage(providerContext, signal, kind, page);
    if (items.length === 0) break;
    for (const item of items) {
      if (!Array.isArray(item.genreIds) || !item.genreIds.includes(genreId)) {
        continue;
      }
      if (
        excludeDaily &&
        item.genreIds.some((g) => EXCLUDED_GENRE_IDS.includes(g))
      ) {
        continue;
      }
      const post = liteToPost(item, base, kind);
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
      return discoverPosts(providerContext, signal, base, "movie", pageNum);
    case "popular-movies":
      return discoverPosts(providerContext, signal, base, "movie", pageNum + 1);
    case "toprated-movies":
      return discoverPosts(providerContext, signal, base, "movie", pageNum + 2);
    case "new-movies":
      return discoverPosts(providerContext, signal, base, "movie", pageNum + 3);
    case "trending-tv":
      return discoverPosts(
        providerContext, signal, base, "tv", pageNum, true,
      );
    case "popular-tv":
      return discoverPosts(
        providerContext, signal, base, "tv", pageNum + 1, true,
      );
    case "toprated-tv":
      return discoverPosts(
        providerContext, signal, base, "tv", pageNum + 2, true,
      );
    case "anime":
      return genreScanPosts(
        providerContext, signal, base, "tv", 16, true, (pageNum - 1) * 20,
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
  const data = await apiGet<SearchResponse>(
    providerContext,
    signal,
    "search",
    { q: searchQuery, page: String(pageNum) },
  );
  const posts: Post[] = [];
  const seen = new Set<string>();
  for (const item of data?.media ?? []) {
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
