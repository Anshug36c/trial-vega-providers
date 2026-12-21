import { Post, ProviderContext } from "../types";
import {
  MediaType,
  getSiteBase,
  postLink,
  tmdbGet,
  tmdbImage,
} from "./shared";

// Nxsha catalog/search (verified live 2026-12-21):
// - Next.js (Turbopack) app. Its only public JSON
//   API is GET /api/home-feed?tabKey=&country= ->
//   {sliderItems, fetchedSections:[{key,
//   contentType, heading, items:[lite]}], ...}.
//   tabKeys: home/movies, tv, anime. Page-1
//   shelves come from named feed sections;
//   deeper pages fall back to TMDB-direct
//   discover. No genre/search/detail JSON API
//   exists — search, genres, meta and episodes
//   use TMDB-direct (the app's metadata source).
// Lite feed items: {id,mediaType,title,poster
// (full URL),genreIds,...}.
// Post links use /movie/{id} and /tv/{id}.

const USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";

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

const EXCLUDED_GENRE_IDS = [10763, 10764, 10766, 10767];

interface FeedItem {
  id?: number;
  mediaType?: string;
  title?: string;
  poster?: string;
  backdrop?: string;
  genreIds?: number[];
}

interface FeedSection {
  key?: string;
  contentType?: string;
  items?: FeedItem[];
}

interface HomeFeed {
  fetchedSections?: FeedSection[];
}

function feedItemToPost(
  item: FeedItem,
  base: string,
  kind: MediaType,
): Post | null {
  if (!item || typeof item.id !== "number" || !Number.isFinite(item.id)) {
    return null;
  }
  const title = (item.title || "").trim();
  if (!title) return null;
  return {
    title,
    link: postLink(base, kind, item.id),
    image: item.poster || item.backdrop || "",
  };
}

async function feedSectionPosts(
  providerContext: ProviderContext,
  signal: AbortSignal | undefined,
  base: string,
  tabKey: string,
  sectionKey: string,
  kind: MediaType,
  excludeDaily = false,
): Promise<Post[]> {
  void providerContext;
  const res = await fetch(
    `${base}/api/home-feed?tabKey=${encodeURIComponent(tabKey)}&country=US`,
    {
      headers: {
        "User-Agent": USER_AGENT,
        Referer: `${base}/`,
        Accept: "application/json",
      },
      signal,
    },
  );
  if (!res.ok) {
    throw new Error(`Nxsha: HTTP ${res.status} for home-feed`);
  }
  const feed = (await res.json()) as HomeFeed;
  const section = (feed?.fetchedSections || []).find(
    (s) => s?.key === sectionKey,
  );
  const posts: Post[] = [];
  const seen = new Set<string>();
  for (const item of section?.items ?? []) {
    if (
      excludeDaily &&
      Array.isArray(item.genreIds) &&
      item.genreIds.some((g) => EXCLUDED_GENRE_IDS.includes(g))
    ) {
      continue;
    }
    const post = feedItemToPost(item, base, kind);
    if (!post || seen.has(post.link)) continue;
    seen.add(post.link);
    posts.push(post);
  }
  return posts.slice(0, 20);
}

// --- TMDB-direct fallback (deeper pages, genres, search) ---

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

async function tmdbDiscoverPosts(
  providerContext: ProviderContext,
  signal: AbortSignal | undefined,
  base: string,
  kind: MediaType,
  params: Record<string, string>,
  page: number,
  excludeDaily = false,
): Promise<Post[]> {
  const data = await tmdbGet<TmdbListResponse>(
    providerContext,
    signal,
    `discover/${kind}`,
    { ...params, page: String(page) },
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

async function tmdbGenrePosts(
  providerContext: ProviderContext,
  signal: AbortSignal | undefined,
  base: string,
  kind: MediaType,
  slug: string,
  skip: number,
): Promise<Post[]> {
  const ids = GENRE_IDS[slug];
  if (!ids) return [];
  const genreId = kind === "movie" ? ids[0] : ids[1];
  const posts: Post[] = [];
  const seen = new Set<string>();
  const target = skip + 20;
  for (let page = 1; page <= 4 && posts.length < target; page++) {
    const data = await tmdbGet<TmdbListResponse>(
      providerContext,
      signal,
      `discover/${kind}`,
      { with_genres: String(genreId), page: String(page) },
    );
    const items = Array.isArray(data?.results) ? data.results : [];
    if (items.length === 0) break;
    for (const item of items) {
      if (
        kind === "tv" &&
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
    if (!GENRE_IDS[section]) return [];
    // Page 1 = movies, page 2+ = TV (daily-filtered).
    if (pageNum < 2) {
      return tmdbGenrePosts(providerContext, signal, base, "movie", section, 0);
    }
    return tmdbGenrePosts(
      providerContext, signal, base, "tv", section, (pageNum - 2) * 20,
    );
  }

  switch (section) {
    case "trending-movies":
      if (pageNum < 2) {
        return feedSectionPosts(providerContext, signal, base, "home", "heroMovies", "movie");
      }
      return tmdbDiscoverPosts(providerContext, signal, base, "movie", { sort_by: "popularity.desc" }, pageNum);
    case "popular-movies":
      if (pageNum < 2) {
        return feedSectionPosts(providerContext, signal, base, "home", "trendingCountryMovie", "movie");
      }
      return tmdbDiscoverPosts(providerContext, signal, base, "movie", { sort_by: "popularity.desc" }, pageNum + 1);
    case "toprated-movies":
      if (pageNum < 2) {
        return feedSectionPosts(providerContext, signal, base, "home", "topRatedMovies", "movie");
      }
      return tmdbDiscoverPosts(providerContext, signal, base, "movie", { sort_by: "vote_average.desc", "vote_count.gte": "1000" }, pageNum);
    case "new-movies":
      if (pageNum < 2) {
        return feedSectionPosts(providerContext, signal, base, "home", "latestMovies", "movie");
      }
      return tmdbDiscoverPosts(providerContext, signal, base, "movie", { sort_by: "release_date.desc" }, pageNum + 2);
    case "trending-tv":
      if (pageNum < 2) {
        return feedSectionPosts(providerContext, signal, base, "home", "heroTV", "tv", true);
      }
      return tmdbDiscoverPosts(providerContext, signal, base, "tv", { sort_by: "popularity.desc" }, pageNum, true);
    case "popular-tv":
      if (pageNum < 2) {
        return feedSectionPosts(providerContext, signal, base, "home", "trendingCountryTv", "tv", true);
      }
      return tmdbDiscoverPosts(providerContext, signal, base, "tv", { sort_by: "popularity.desc" }, pageNum + 1, true);
    case "toprated-tv":
      if (pageNum < 2) {
        return feedSectionPosts(providerContext, signal, base, "home", "topRatedTV", "tv", true);
      }
      return tmdbDiscoverPosts(providerContext, signal, base, "tv", { sort_by: "vote_average.desc", "vote_count.gte": "1000" }, pageNum, true);
    case "anime":
      if (pageNum < 2) {
        return feedSectionPosts(providerContext, signal, base, "anime", "trendingAnime", "tv", true);
      }
      return tmdbDiscoverPosts(
        providerContext, signal, base, "tv",
        { with_genres: "16", with_original_language: "ja", sort_by: "popularity.desc" },
        pageNum, true,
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
  const data = await tmdbGet<TmdbListResponse>(
    providerContext,
    signal,
    "search/multi",
    { query: searchQuery, page: String(pageNum) },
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
