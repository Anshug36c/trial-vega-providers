import { Post, ProviderContext } from "../types";
import {
  MediaType,
  apiGet,
  getSiteBase,
  postLink,
} from "./shared";

// Zoryva catalog/search (verified live 2026-12-21):
// - Own API at zoryva.me/api:
//   GET browse?type=movie|tv|anime&page=&genre=<name>
//     (genre is a NAME like "Comedy", case-insensitive)
//     -> {items, hasMore},
//   GET home -> {rows:[{key,title,type,items}]},
//   GET search?q=&page= -> {items}.
//   Normalized items: {id:"tmdb-{n}", externalId,
//   mediaType, title, posterPath(full), genres[]
//   (names), releaseYear}.
// - Daily-broadcast genres are filtered client-
//   side on TV/anime shelves (by genre name).
// Post links use /movie/{id} and /tv/{id}.

interface NormItem {
  id?: string;
  externalId?: number;
  mediaType?: string;
  title?: string;
  posterPath?: string;
  backdropPath?: string;
  genres?: string[];
}

interface BrowseResponse {
  items?: NormItem[];
}

interface HomeRow {
  key?: string;
  items?: NormItem[];
}

interface HomeResponse {
  rows?: HomeRow[];
}

const EXCLUDED_GENRE_NAMES = ["News", "Reality", "Soap", "Talk"];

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
  kids: "Family",
  music: "Music",
  mystery: "Mystery",
  romance: "Romance",
  "sci-fi": "Sci-Fi",
  thriller: "Thriller",
  war: "War",
  western: "Western",
};

function itemId(item: NormItem): number | null {
  if (typeof item.externalId === "number" && Number.isFinite(item.externalId)) {
    return item.externalId;
  }
  const m = (item.id || "").match(/^tmdb-(\d+)$/);
  return m ? Number(m[1]) : null;
}

function itemToPost(item: NormItem, base: string, kind: MediaType): Post | null {
  if (!item) return null;
  const id = itemId(item);
  if (id === null) return null;
  const title = (item.title || "").trim();
  if (!title) return null;
  return {
    title,
    link: postLink(base, kind, id),
    image: item.posterPath || item.backdropPath || "",
  };
}

function isDaily(item: NormItem): boolean {
  return (
    Array.isArray(item.genres) &&
    item.genres.some((g) => EXCLUDED_GENRE_NAMES.includes(g))
  );
}

function collect(
  items: NormItem[],
  base: string,
  kind: MediaType,
  excludeDaily: boolean,
): Post[] {
  const posts: Post[] = [];
  const seen = new Set<string>();
  for (const item of items) {
    if (excludeDaily && isDaily(item)) continue;
    const post = itemToPost(item, base, kind);
    if (!post || seen.has(post.link)) continue;
    seen.add(post.link);
    posts.push(post);
  }
  return posts.slice(0, 20);
}

async function browseList(
  providerContext: ProviderContext,
  signal: AbortSignal | undefined,
  base: string,
  type: string,
  kind: MediaType,
  page: number,
  genreName?: string,
  excludeDaily = false,
): Promise<Post[]> {
  const params: Record<string, string> = {
    type,
    page: String(Math.max(1, page)),
  };
  if (genreName) params.genre = genreName;
  const data = await apiGet<BrowseResponse>(providerContext, signal, "browse", params);
  return collect(Array.isArray(data?.items) ? data.items : [], base, kind, excludeDaily);
}

async function homeRowList(
  providerContext: ProviderContext,
  signal: AbortSignal | undefined,
  base: string,
  rowKey: string,
  kind: MediaType,
  excludeDaily = false,
): Promise<Post[]> {
  const data = await apiGet<HomeResponse>(providerContext, signal, "home");
  const row = (Array.isArray(data?.rows) ? data.rows : []).find(
    (r) => r?.key === rowKey,
  );
  return collect(
    Array.isArray(row?.items) ? row.items : [],
    base,
    kind,
    excludeDaily,
  );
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
      return browseList(providerContext, signal, base, "movie", "movie", 1, genreName);
    }
    return browseList(
      providerContext, signal, base, "tv", "tv", pageNum - 1, genreName, true,
    );
  }

  switch (section) {
    case "trending-movies":
      return browseList(providerContext, signal, base, "movie", "movie", pageNum);
    case "popular-movies":
      if (pageNum < 2) {
        return homeRowList(providerContext, signal, base, "popular-movies", "movie");
      }
      return browseList(providerContext, signal, base, "movie", "movie", pageNum + 1);
    case "toprated-movies":
      if (pageNum < 2) {
        return homeRowList(providerContext, signal, base, "top-rated", "movie");
      }
      return browseList(providerContext, signal, base, "movie", "movie", pageNum + 1);
    case "new-movies":
      if (pageNum < 2) {
        return homeRowList(providerContext, signal, base, "new-releases", "movie");
      }
      return browseList(providerContext, signal, base, "movie", "movie", pageNum + 2);
    case "trending-tv":
      return browseList(providerContext, signal, base, "tv", "tv", pageNum, undefined, true);
    case "popular-tv":
      if (pageNum < 2) {
        return homeRowList(providerContext, signal, base, "popular-tv", "tv", true);
      }
      return browseList(providerContext, signal, base, "tv", "tv", pageNum + 1, undefined, true);
    case "toprated-tv":
      return browseList(providerContext, signal, base, "tv", "tv", pageNum + 1, undefined, true);
    case "anime":
      if (pageNum < 2) {
        return homeRowList(providerContext, signal, base, "trending-anime", "tv", true);
      }
      return browseList(providerContext, signal, base, "anime", "tv", pageNum, undefined, true);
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
  const data = await apiGet<BrowseResponse>(providerContext, signal, "search", {
    q: searchQuery,
    page: String(pageNum),
  });
  const posts: Post[] = [];
  const seen = new Set<string>();
  for (const item of Array.isArray(data?.items) ? data.items : []) {
    const kind: MediaType | null =
      item.mediaType === "movie"
        ? "movie"
        : item.mediaType === "tv" || item.mediaType === "anime"
          ? "tv"
          : null;
    if (!kind) continue;
    const post = itemToPost(item, base, kind);
    if (!post || seen.has(post.link)) continue;
    seen.add(post.link);
    posts.push(post);
  }
  return posts;
};
