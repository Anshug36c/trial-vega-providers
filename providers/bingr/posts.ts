import { Post, ProviderContext } from "../types";
import {
  MediaType,
  apiGet,
  getSiteBase,
  postLink,
  tmdbImage,
} from "./shared";

// Bingr catalog/search (verified live 2026-12-21) via
// the site's own API (api.bingr.st/api):
// - discover: GET /discover/{movie|tv}?genre|with_genres=&sort_by=&min_votes=&page=
//   -> {page,total_pages,results:[lite items]}
// - search:   GET /search?q=&page= -> same shape
// Lite items: {id,type,title,year,poster,backdrop,rating,
// overview} (poster is a full TMDB image URL; no
// genre_ids/original_language, so no in-code daily
// filter is possible). There is no trending endpoint;
// trending shelves use the popularity discover feed.
// Post links use /movie/{id} and /tv/{id}.

interface BingrItem {
  id?: number;
  type?: string;
  title?: string;
  name?: string;
  poster?: string | null;
  backdrop?: string | null;
}

interface ListResponse {
  results?: BingrItem[];
}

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

function toPost(item: BingrItem, base: string, kind: MediaType): Post | null {
  if (!item || typeof item.id !== "number" || !Number.isFinite(item.id)) {
    return null;
  }
  const title = (item.title || item.name || "").trim();
  if (!title) return null;
  return {
    title,
    link: postLink(base, kind, item.id),
    image: tmdbImage(item.poster, "w500"),
  };
}

async function discoverPosts(
  providerContext: ProviderContext,
  signal: AbortSignal | undefined,
  base: string,
  kind: MediaType,
  params: Record<string, string>,
  pageNum: number,
): Promise<Post[]> {
  const data = await apiGet<ListResponse>(
    providerContext,
    signal,
    kind === "movie" ? "discover/movie" : "discover/tv",
    { ...params, page: String(pageNum) },
  );
  const items = Array.isArray(data?.results) ? data.results : [];
  const posts: Post[] = [];
  const seen = new Set<string>();
  for (const item of items) {
    const post = toPost(item, base, kind);
    if (!post || seen.has(post.link)) continue;
    seen.add(post.link);
    posts.push(post);
  }
  return posts;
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
    // Page 1 = movies, page 2+ = TV.
    if (pageNum < 2) {
      return discoverPosts(
        providerContext, signal, base, "movie",
        { genre: String(ids[0]), sort_by: "popularity.desc" }, pageNum,
      );
    }
    return discoverPosts(
      providerContext, signal, base, "tv",
      { with_genres: String(ids[1]), sort_by: "popularity.desc" }, pageNum - 1,
    );
  }

  switch (section) {
    case "trending-movies":
    case "popular-movies":
      return discoverPosts(
        providerContext, signal, base, "movie",
        { sort_by: "popularity.desc" }, pageNum,
      );
    case "toprated-movies":
      return discoverPosts(
        providerContext, signal, base, "movie",
        { sort_by: "vote_average.desc", min_votes: "1000" }, pageNum,
      );
    case "new-movies":
      return discoverPosts(
        providerContext, signal, base, "movie",
        { sort_by: "primary_release_date.desc" }, pageNum,
      );
    case "trending-tv":
    case "popular-tv":
      return discoverPosts(
        providerContext, signal, base, "tv",
        { sort_by: "popularity.desc" }, pageNum,
      );
    case "toprated-tv":
      return discoverPosts(
        providerContext, signal, base, "tv",
        { sort_by: "vote_average.desc", min_votes: "500" }, pageNum,
      );
    case "anime":
      return discoverPosts(
        providerContext, signal, base, "tv",
        { with_genres: "16", sort_by: "popularity.desc" }, pageNum,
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
  const data = await apiGet<ListResponse>(
    providerContext,
    signal,
    "search",
    { q: searchQuery, page: String(pageNum) },
  );
  const posts: Post[] = [];
  const seen = new Set<string>();
  for (const item of data?.results ?? []) {
    if (!item || typeof item.id !== "number" || !Number.isFinite(item.id)) {
      continue;
    }
    // AniList-backed "anime" results carry AniList ids,
    // not TMDB ids — skip them.
    const kind: MediaType | null =
      item.type === "movie"
        ? "movie"
        : item.type === "tv"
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
      image: tmdbImage(item.poster, "w500"),
    });
  }
  return posts;
};
