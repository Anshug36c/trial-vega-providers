import { Post, ProviderContext } from "../types";
import {
  MediaType,
  apiGet,
  getSiteBase,
  postLink,
} from "./shared";

// NomorFlix catalog/search (verified live 2026-12-21):
// - Encrypted JSON API (shared.ts decrypts):
//   GET library/browse/{movies|tvshows}?page=&sort={popular|rating}&genres=
//     -> {page,count,results:[{tmdb_id,title,poster,backdrop,year,rating,genres:[names]}]}
//   GET library/latest/{movies|tvshows} -> {results:[{tmdb_id,...,quality}]}
//   GET metadata/search?q=&type=all&sort=popular
//     -> {query,count,results:[{media_type,tmdb_id,title,poster,...}]}
// - Daily-broadcast genres (News/Talk/Reality/Soap
//   by name) are filtered in-code on TV rows.
// - Genre shelves scan browse pages filtering by
//   genre names; anime scans tvshows for Animation.
// Post links use /movie/{id} and /tv/{id}.

interface BrowseItem {
  tmdb_id?: number | string;
  title?: string;
  poster?: string;
  genres?: string[];
}

interface BrowseResponse {
  results?: BrowseItem[];
}

interface SearchItem {
  media_type?: string;
  tmdb_id?: number | string;
  title?: string;
  poster?: string;
}

interface SearchResponse {
  results?: SearchItem[];
}

const DAILY_GENRE_NAMES = ["News", "Talk", "Reality", "Soap"];

// Slug -> [movie genre names, tv genre names].
// Browse items carry short unified genre names
// (verified live: "Action", "Sci-Fi", "War", ...)
// for both kinds.
const GENRE_NAMES: Record<string, [string[], string[]]> = {
  action: [["Action"], ["Action"]],
  adventure: [["Adventure"], ["Adventure"]],
  animation: [["Animation"], ["Animation"]],
  comedy: [["Comedy"], ["Comedy"]],
  crime: [["Crime"], ["Crime"]],
  documentary: [["Documentary"], ["Documentary"]],
  drama: [["Drama"], ["Drama"]],
  family: [["Family"], ["Family"]],
  fantasy: [["Fantasy"], ["Fantasy"]],
  history: [["History"], ["History"]],
  horror: [["Horror"], ["Horror"]],
  kids: [["Family"], ["Kids"]],
  music: [["Music"], ["Music"]],
  mystery: [["Mystery"], ["Mystery"]],
  romance: [["Romance"], ["Romance"]],
  "sci-fi": [["Sci-Fi", "Science Fiction"], ["Sci-Fi", "Science Fiction"]],
  thriller: [["Thriller"], ["Thriller"]],
  war: [["War"], ["War"]],
  western: [["Western"], ["Western"]],
};

function browseToPost(
  item: BrowseItem,
  base: string,
  kind: MediaType,
): Post | null {
  const id =
    typeof item?.tmdb_id === "number"
      ? item.tmdb_id
      : typeof item?.tmdb_id === "string"
        ? Number(item.tmdb_id)
        : NaN;
  if (!Number.isFinite(id) || id <= 0) return null;
  const title = (item.title || "").trim();
  if (!title) return null;
  return {
    title,
    link: postLink(base, kind, id),
    image: item.poster || "",
  };
}

async function browsePosts(
  providerContext: ProviderContext,
  signal: AbortSignal | undefined,
  base: string,
  kind: MediaType,
  startPage: number,
  opts: { sort?: string; excludeDaily?: boolean } = {},
): Promise<Post[]> {
  const posts: Post[] = [];
  const seen = new Set<string>();
  const target = opts.excludeDaily ? 12 : 20;
  let page = startPage;
  for (let attempt = 0; attempt < 3 && posts.length < target; attempt++) {
    const data = await apiGet<BrowseResponse>(
      providerContext,
      signal,
      `library/browse/${kind === "movie" ? "movies" : "tvshows"}`,
      { page: String(page), sort: opts.sort || "popular" },
    );
    const items = Array.isArray(data?.results) ? data.results : [];
    if (items.length === 0) break;
    for (const item of items) {
      if (
        opts.excludeDaily &&
        Array.isArray(item.genres) &&
        item.genres.some((g) => DAILY_GENRE_NAMES.includes(g))
      ) {
        continue;
      }
      const post = browseToPost(item, base, kind);
      if (!post || seen.has(post.link)) continue;
      seen.add(post.link);
      posts.push(post);
    }
    if (!opts.excludeDaily) break;
    page++;
  }
  return posts.slice(0, 20);
}

async function latestMoviePosts(
  providerContext: ProviderContext,
  signal: AbortSignal | undefined,
  base: string,
): Promise<Post[]> {
  const data = await apiGet<BrowseResponse>(
    providerContext,
    signal,
    "library/latest/movies",
  );
  const posts: Post[] = [];
  const seen = new Set<string>();
  for (const item of Array.isArray(data?.results) ? data.results : []) {
    const post = browseToPost(item, base, "movie");
    if (!post || seen.has(post.link)) continue;
    seen.add(post.link);
    posts.push(post);
    if (posts.length >= 20) break;
  }
  return posts;
}

// Scan browse pages for items carrying one of the
// wanted genre names (genre param exists server-side
// too, but scanning is uniform across kinds).
async function genreScanPosts(
  providerContext: ProviderContext,
  signal: AbortSignal | undefined,
  base: string,
  kind: MediaType,
  wanted: string[],
  excludeDaily: boolean,
  skip: number,
): Promise<Post[]> {
  const posts: Post[] = [];
  const seen = new Set<string>();
  const target = skip + 20;
  for (let page = 1; page <= 10 && posts.length < target; page++) {
    const data = await apiGet<BrowseResponse>(
      providerContext,
      signal,
      `library/browse/${kind === "movie" ? "movies" : "tvshows"}`,
      { page: String(page), sort: "popular" },
    );
    const items = Array.isArray(data?.results) ? data.results : [];
    if (items.length === 0) break;
    for (const item of items) {
      if (!Array.isArray(item.genres)) continue;
      if (!item.genres.some((g) => wanted.includes(g))) continue;
      if (
        excludeDaily &&
        item.genres.some((g) => DAILY_GENRE_NAMES.includes(g))
      ) {
        continue;
      }
      const post = browseToPost(item, base, kind);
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
    const names = GENRE_NAMES[section];
    if (!names) return [];
    // Page 1 = movies, page 2+ = TV (daily-filtered).
    if (pageNum < 2) {
      return genreScanPosts(
        providerContext, signal, base, "movie", names[0], false, 0,
      );
    }
    return genreScanPosts(
      providerContext, signal, base, "tv", names[1], true, (pageNum - 2) * 20,
    );
  }

  switch (section) {
    case "trending-movies":
      return browsePosts(providerContext, signal, base, "movie", pageNum);
    case "popular-movies":
      return browsePosts(providerContext, signal, base, "movie", pageNum + 1);
    case "toprated-movies":
      return browsePosts(
        providerContext, signal, base, "movie", pageNum, { sort: "rating" },
      );
    case "new-movies":
      if (pageNum < 2) {
        return latestMoviePosts(providerContext, signal, base);
      }
      return browsePosts(providerContext, signal, base, "movie", pageNum);
    case "trending-tv":
      return browsePosts(
        providerContext, signal, base, "tv", pageNum, { excludeDaily: true },
      );
    case "popular-tv":
      return browsePosts(
        providerContext, signal, base, "tv", pageNum + 1, { excludeDaily: true },
      );
    case "toprated-tv":
      return browsePosts(
        providerContext, signal, base, "tv", pageNum,
        { sort: "rating", excludeDaily: true },
      );
    case "anime":
      return genreScanPosts(
        providerContext, signal, base, "tv", ["Animation"], true,
        (pageNum - 1) * 20,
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
    "metadata/search",
    { q: searchQuery, type: "all", sort: "popular", page: String(pageNum) },
  );
  const posts: Post[] = [];
  const seen = new Set<string>();
  for (const item of data?.results ?? []) {
    if (!item || typeof item.tmdb_id !== "number" || !Number.isFinite(item.tmdb_id)) {
      continue;
    }
    const kind: MediaType | null =
      item.media_type === "movie"
        ? "movie"
        : item.media_type === "tv"
          ? "tv"
          : null;
    if (!kind) continue;
    const title = (item.title || "").trim();
    if (!title) continue;
    const link = postLink(base, kind, item.tmdb_id);
    if (seen.has(link)) continue;
    seen.add(link);
    posts.push({ title, link, image: item.poster || "" });
  }
  return posts;
};
