import { Post, ProviderContext } from "../types";
import {
  MediaType,
  apiGet,
  getSiteBase,
  postLink,
} from "./shared";

// Reelby catalog/search (verified live 2026-12-21):
// - Everything goes through the site's keyless
//   content API (reelby.st/api): /discover for
//   shelves/genre/anime, /search for search.
// - Discover params: type={movie|tv},
//   sort={popular|rating|newest}, genre={TMDB genre
//   name} (numeric ids -> 400), page=.
// - Items are full detail-shaped objects (poster is
//   an absolute TMDB w342 url, genres are names).
// - Daily-broadcast genres (News/Talk/Reality/Soap)
//   are filtered in-code on TV rows.
// Post links use /movie/{id} and /tv/{id}.

interface LiteItem {
  id?: number;
  type?: string;
  title?: string;
  isAnime?: boolean;
  genres?: string[];
  poster?: string;
}

interface DiscoverResponse {
  titles?: LiteItem[];
}

const DAILY_GENRE_NAMES = ["News", "Talk", "Reality", "Soap"];

// Reelby genre filter names (canonical TMDB movie
// genre names; numeric ids are rejected with 400).
const GENRE_NAMES: Record<string, string> = {
  action: "Action",
  adventure: "Adventure",
  animation: "Animation",
  comedy: "Comedy",
  crime: "Crime",
  documentary: "Documentary",
  drama: "Drama",
  family: "Family",
  fantasy: "Fantasy",
  history: "History",
  horror: "Horror",
  kids: "Kids",
  music: "Music",
  mystery: "Mystery",
  romance: "Romance",
  "sci-fi": "Science Fiction",
  thriller: "Thriller",
  war: "War",
  western: "Western",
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
    image: item.poster || "",
  };
}

async function discoverPosts(
  providerContext: ProviderContext,
  signal: AbortSignal | undefined,
  base: string,
  params: Record<string, string>,
  kind: MediaType,
  startPage: number,
  opts: { excludeDaily?: boolean; animeOnly?: boolean } = {},
): Promise<Post[]> {
  const posts: Post[] = [];
  const seen = new Set<string>();
  const filtering = !!(opts.excludeDaily || opts.animeOnly);
  const target = filtering ? 12 : 20;
  let page = startPage;

  for (let attempt = 0; attempt < 4 && posts.length < target; attempt++) {
    const data = await apiGet<DiscoverResponse>(
      providerContext,
      signal,
      "discover",
      { ...params, page: String(page) },
    );
    const items = Array.isArray(data?.titles) ? data.titles : [];
    if (items.length === 0) break;
    for (const item of items) {
      if (opts.animeOnly && item.isAnime !== true) continue;
      if (
        opts.excludeDaily &&
        Array.isArray(item.genres) &&
        item.genres.some((g) => DAILY_GENRE_NAMES.includes(g))
      ) {
        continue;
      }
      const post = liteToPost(item, base, kind);
      if (!post || seen.has(post.link)) continue;
      seen.add(post.link);
      posts.push(post);
    }
    if (!filtering) break;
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
    const genreName = GENRE_NAMES[section];
    if (!genreName) return [];
    // Page 1 = movies, page 2+ = TV (daily-filtered).
    if (pageNum < 2) {
      return discoverPosts(
        providerContext, signal, base,
        { type: "movie", genre: genreName, sort: "popular" },
        "movie", pageNum,
      );
    }
    return discoverPosts(
      providerContext, signal, base,
      { type: "tv", genre: genreName, sort: "popular" },
      "tv", pageNum - 1, { excludeDaily: true },
    );
  }

  switch (section) {
    case "trending-movies":
      return discoverPosts(
        providerContext, signal, base,
        { type: "movie", sort: "popular" }, "movie", pageNum,
      );
    case "popular-movies":
      return discoverPosts(
        providerContext, signal, base,
        { type: "movie", sort: "popular" }, "movie", pageNum + 1,
      );
    case "toprated-movies":
      return discoverPosts(
        providerContext, signal, base,
        { type: "movie", sort: "rating" }, "movie", pageNum,
      );
    case "new-movies":
      return discoverPosts(
        providerContext, signal, base,
        { type: "movie", sort: "newest" }, "movie", pageNum,
      );
    case "trending-tv":
      return discoverPosts(
        providerContext, signal, base,
        { type: "tv", sort: "popular" }, "tv", pageNum,
        { excludeDaily: true },
      );
    case "popular-tv":
      return discoverPosts(
        providerContext, signal, base,
        { type: "tv", sort: "popular" }, "tv", pageNum + 1,
        { excludeDaily: true },
      );
    case "toprated-tv":
      return discoverPosts(
        providerContext, signal, base,
        { type: "tv", sort: "rating" }, "tv", pageNum,
        { excludeDaily: true },
      );
    case "anime":
      return discoverPosts(
        providerContext, signal, base,
        { type: "tv", sort: "popular" }, "tv", pageNum,
        { excludeDaily: true, animeOnly: true },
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
  const data = await apiGet<DiscoverResponse>(
    providerContext,
    signal,
    "search",
    { q: searchQuery, page: String(pageNum) },
  );
  const posts: Post[] = [];
  const seen = new Set<string>();
  for (const item of data?.titles ?? []) {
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
