import { Post, ProviderContext } from "../types";
import {
  ACTION_DISCOVER_MOVIES,
  ACTION_DISCOVER_SHOWS,
  ACTION_SEARCH_MOVIES,
  ACTION_SEARCH_SHOWS,
  MediaType,
  callAction,
  extractBalancedJson,
  fetchFlightText,
  getSiteBase,
  postLink,
  tmdbImage,
} from "./shared";

// Watched catalog/search (verified live 2026-12-21) via
// the site's Next.js server actions:
// - discoverMoviesAction /discoverShowsAction
//   POST /movies|/shows [{genreId,sortBy,...}, page]
//   -> {page, results:[TMDB items], total_pages}
// - searchMoviesAction / searchShowsAction [query, page]
// - Home rows (topMoviesWeek/topShowsWeek) are parsed
//   from the /home SSR flight payload.
// TV News/Talk/Reality/Soap filtered in-code via
// genre_ids. Post links use /browse/{movie|tv}/{id}.

interface TmdbItem {
  id?: number;
  title?: string;
  name?: string;
  poster_path?: string | null;
  genre_ids?: number[];
  original_language?: string;
}

interface DiscoverResponse {
  page?: number;
  results?: TmdbItem[];
  total_pages?: number;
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

function toPost(item: TmdbItem, base: string, kind: MediaType): Post | null {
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

function isDaily(item: TmdbItem): boolean {
  return (
    Array.isArray(item.genre_ids) &&
    item.genre_ids.some((g) => EXCLUDED_GENRE_IDS.includes(g))
  );
}

type FilterFn = (item: TmdbItem) => boolean;

function collectPosts(
  items: TmdbItem[],
  base: string,
  kind: MediaType,
  seen: Set<string>,
  out: Post[],
  keep?: FilterFn,
): void {
  for (const item of items) {
    if (keep && !keep(item)) continue;
    const post = toPost(item, base, kind);
    if (!post || seen.has(post.link)) continue;
    seen.add(post.link);
    out.push(post);
  }
}

// Discover via server action with optional multi-page
// fill (used when a filter drops many rows, e.g. the
// TV daily-genre filter or the anime language filter).
async function discoverPosts(
  providerContext: ProviderContext,
  signal: AbortSignal | undefined,
  base: string,
  kind: MediaType,
  filters: Record<string, unknown>,
  startPage: number,
  keep?: FilterFn,
): Promise<Post[]> {
  const posts: Post[] = [];
  const seen = new Set<string>();
  const target = keep ? 12 : 20;
  let page = startPage;
  for (let attempt = 0; attempt < 3 && posts.length < target; attempt++) {
    const data = await callAction<DiscoverResponse>(
      providerContext,
      signal,
      kind === "movie" ? "/movies" : "/shows",
      kind === "movie" ? ACTION_DISCOVER_MOVIES : ACTION_DISCOVER_SHOWS,
      [filters, page],
    );
    const items = Array.isArray(data?.results) ? data.results : [];
    if (items.length === 0) break;
    collectPosts(items, base, kind, seen, posts, keep);
    if (!keep) break;
    page++;
  }
  return posts.slice(0, 20);
}

const dailyKeep: FilterFn = (item) => !isDaily(item);

// Home SSR rows ("Top movies of the week" / "Top shows
// of the week"): ProviderRow props embedded in the
// /home flight payload as key -> {title, items:[...]}.
async function homeRowPosts(
  providerContext: ProviderContext,
  signal: AbortSignal | undefined,
  base: string,
  rowKey: string,
  kind: MediaType,
  keep?: FilterFn,
): Promise<Post[]> {
  const flight = await fetchFlightText(
    providerContext,
    signal,
    `${base}/home`,
  );
  const marker = `,"${rowKey}",{"title":`;
  const at = flight.indexOf(marker);
  if (at < 0) return [];
  const itemsAt = flight.indexOf('"items":[', at);
  if (itemsAt < 0) return [];
  const items = extractBalancedJson(
    flight,
    itemsAt + '"items":'.length,
  ) as TmdbItem[];
  if (!Array.isArray(items)) return [];
  const posts: Post[] = [];
  collectPosts(items, base, kind, new Set<string>(), posts, keep);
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
      return discoverPosts(
        providerContext, signal, base, "movie",
        { genreId: ids[0], sortBy: "popularity.desc" }, pageNum,
      );
    }
    return discoverPosts(
      providerContext, signal, base, "tv",
      { genreId: ids[1], sortBy: "popularity.desc" }, pageNum - 1, dailyKeep,
    );
  }

  switch (section) {
    case "trending-movies":
      // Home "Top movies of the week" row (page 1 only).
      if (pageNum > 1) return [];
      return homeRowPosts(
        providerContext, signal, base, "topMoviesWeek", "movie",
      );
    case "popular-movies":
      return discoverPosts(
        providerContext, signal, base, "movie",
        { sortBy: "popularity.desc" }, pageNum,
      );
    case "toprated-movies":
      return discoverPosts(
        providerContext, signal, base, "movie",
        { sortBy: "vote_average.desc" }, pageNum,
      );
    case "new-movies":
      return discoverPosts(
        providerContext, signal, base, "movie",
        { sortBy: "primary_release_date.desc" }, pageNum,
      );
    case "trending-tv":
      if (pageNum > 1) return [];
      return homeRowPosts(
        providerContext, signal, base, "topShowsWeek", "tv", dailyKeep,
      );
    case "popular-tv":
      return discoverPosts(
        providerContext, signal, base, "tv",
        { sortBy: "popularity.desc" }, pageNum, dailyKeep,
      );
    case "toprated-tv":
      return discoverPosts(
        providerContext, signal, base, "tv",
        { sortBy: "vote_average.desc" }, pageNum, dailyKeep,
      );
    case "anime":
      return discoverPosts(
        providerContext, signal, base, "tv",
        { genreId: 16, sortBy: "popularity.desc" }, pageNum,
        (item) => item.original_language === "ja",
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
  const [movies, shows] = await Promise.all([
    callAction<DiscoverResponse>(
      providerContext, signal, "/movies", ACTION_SEARCH_MOVIES,
      [searchQuery, pageNum],
    ),
    callAction<DiscoverResponse>(
      providerContext, signal, "/shows", ACTION_SEARCH_SHOWS,
      [searchQuery, pageNum],
    ),
  ]);
  const posts: Post[] = [];
  const seen = new Set<string>();
  collectPosts(
    Array.isArray(movies?.results) ? movies.results : [],
    base, "movie", seen, posts,
  );
  collectPosts(
    Array.isArray(shows?.results) ? shows.results : [],
    base, "tv", seen, posts, dailyKeep,
  );
  return posts;
};
