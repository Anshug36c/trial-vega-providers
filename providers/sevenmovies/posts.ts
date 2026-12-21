import { Post, ProviderContext } from "../types";
import { MediaType, apiGet, getApiBase, tmdbImage } from "./shared";

// 7Movies home rows + genre shelves + search via the site API
// (verified live 2026-12-21):
//   GET /api/discover?type={movie|tv}&page={n}[&genre={id}]
//       [&lang={ja|ko}][&year={yyyy}]
//     -> {items:[{id,title,mediaType,poster,...}], totalPages}
//   GET /api/search?q={query} -> {results:[...], people:[...]}
//
// The discover items carry no genre ids / vote counts, so the rows
// whose items could be unstreamable daily broadcasts (News/Talk/
// Reality) or brand-new unindexed titles get a light detail filter:
// each candidate's /api/detail genres + vote_count are checked and
// filtered. Direct links to such titles still resolve meta/streams.

interface DiscoverItem {
  id?: number;
  title?: string;
  name?: string;
  mediaType?: string;
  poster?: string;
  backdrop?: string;
  logo?: string;
  rating?: number;
  year?: string;
  releaseDate?: string;
  genre?: string;
}

interface DiscoverResponse {
  items?: DiscoverItem[];
  page?: number;
  totalPages?: number;
  totalResults?: number;
}

interface SearchItem extends DiscoverItem {
  description?: string;
}

interface SearchResponse {
  results?: SearchItem[];
  people?: unknown[];
}

interface DetailGenre {
  id?: number;
  name?: string;
}

interface DetailLite {
  genres?: DetailGenre[];
  vote_count?: number;
}

interface DetailResponse {
  detail?: DetailLite;
}

// TMDB genres for daily News bulletins, Talk shows, Reality
// variety strips and long-running Soap operas. Their episodes
// have no sources on the streaming backends (verified across the
// ArrowTV-family providers — e.g. Coronation Street / EastEnders /
// Goede Tijden L&O-style daily serials 404 on PunkFlix and have no
// Zendaya manifest), so filter them out of the curated rows.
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

interface DetailInfo {
  genreIds: number[];
  voteCount?: number;
}

const detailInfoCache = new Map<string, DetailInfo | null>();

async function getDetailInfo(
  providerContext: ProviderContext,
  signal: AbortSignal | undefined,
  item: DiscoverItem,
  fallbackType?: MediaType,
): Promise<DetailInfo | null> {
  const type: MediaType =
    item.mediaType === "tv" || item.mediaType === "movie"
      ? item.mediaType
      : fallbackType ?? "movie";
  const cacheKey = `${type}:${item.id}`;
  if (detailInfoCache.has(cacheKey)) return detailInfoCache.get(cacheKey) ?? null;
  try {
    const data = await apiGet<DetailResponse>(providerContext, signal, "detail", {
      id: String(item.id),
      type,
    });
    const detail = data?.detail;
    const genreIds = Array.isArray(detail?.genres)
      ? detail.genres
          .map((g) =>
            typeof g === "number" ? g : (g as DetailGenre)?.id,
          )
          .filter((n): n is number => typeof n === "number" && Number.isFinite(n))
      : [];
    const info: DetailInfo = {
      genreIds,
      voteCount:
        typeof detail?.vote_count === "number" ? detail.vote_count : undefined,
    };
    if (detailInfoCache.size > 500) detailInfoCache.clear();
    detailInfoCache.set(cacheKey, info);
    return info;
  } catch {
    // Detail lookup is best-effort — keep the item on failure.
    return null;
  }
}

interface DetailFilterOptions {
  excludeDaily?: boolean;
  minVotes?: number;
}

async function passesDetailFilters(
  providerContext: ProviderContext,
  signal: AbortSignal | undefined,
  item: DiscoverItem,
  fallbackType: MediaType | undefined,
  opts: DetailFilterOptions,
): Promise<boolean> {
  const info = await getDetailInfo(providerContext, signal, item, fallbackType);
  if (!info) return true;
  if (
    opts.excludeDaily &&
    info.genreIds.some((g) => EXCLUDED_GENRE_IDS.includes(g))
  ) {
    return false;
  }
  if (
    opts.minVotes !== undefined &&
    !(typeof info.voteCount === "number" && info.voteCount >= opts.minVotes)
  ) {
    return false;
  }
  return true;
}

function itemKind(item: DiscoverItem, fallbackType?: MediaType): MediaType | null {
  if (item.mediaType === "movie" || item.mediaType === "tv") {
    return item.mediaType;
  }
  return fallbackType ?? null;
}

function toPost(
  item: DiscoverItem,
  base: string,
  fallbackType?: MediaType,
): Post | null {
  if (!item || typeof item.id !== "number" || !Number.isFinite(item.id)) {
    return null;
  }
  const kind = itemKind(item, fallbackType);
  if (!kind) return null;
  const title = (item.title || item.name || "").trim();
  if (!title) return null;
  const image =
    typeof item.poster === "string" && item.poster
      ? item.poster.startsWith("http://") || item.poster.startsWith("https://")
        ? item.poster
        : tmdbImage(item.poster, "w342")
      : "";
  return {
    title,
    link: `${base}/${kind}/${item.id}`,
    image,
  };
}

function appendPosts(
  target: Post[],
  seen: Set<string>,
  items: DiscoverItem[],
  base: string,
  fallbackType?: MediaType,
): void {
  for (const item of items) {
    const post = toPost(item, base, fallbackType);
    if (!post || seen.has(post.link)) continue;
    seen.add(post.link);
    target.push(post);
  }
}

// Fetch discover pages until `target` posts are collected (used for
// the detail-filtered rows). Unfiltered rows stop after page one.
async function collectDiscoverPosts(
  providerContext: ProviderContext,
  signal: AbortSignal | undefined,
  base: string,
  params: Record<string, string>,
  fallbackType: MediaType,
  opts?: { filter?: DetailFilterOptions; target?: number },
): Promise<Post[]> {
  const posts: Post[] = [];
  const seen = new Set<string>();
  const target = opts?.target ?? 20;
  let page = parseInt(params.page || "1", 10);
  if (!Number.isFinite(page) || page < 1) page = 1;

  for (let attempt = 0; attempt < 3 && posts.length < target; attempt++) {
    const data = await apiGet<DiscoverResponse>(providerContext, signal, "discover", {
      ...params,
      page: String(page),
    });
    const items = Array.isArray(data?.items) ? data.items : [];
    if (items.length === 0) break;

    let filtered = items;
    if (opts?.filter) {
      const checks = await Promise.all(
        items.map(async (item) => ({
          item,
          ok: await passesDetailFilters(
            providerContext,
            signal,
            item,
            fallbackType,
            opts.filter as DetailFilterOptions,
          ),
        })),
      );
      filtered = checks.filter((c) => c.ok).map((c) => c.item);
    }

    appendPosts(posts, seen, filtered, base, fallbackType);
    if (!opts?.filter) break;
    page++;
  }
  return posts.slice(0, 20);
}

function interleave(a: Post[], b: Post[]): Post[] {
  const out: Post[] = [];
  const max = Math.max(a.length, b.length);
  for (let i = 0; i < max; i++) {
    if (a[i]) out.push(a[i]);
    if (b[i]) out.push(b[i]);
  }
  return out;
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
  const base = await getApiBase(providerContext);
  const segments = filter.split("/").filter(Boolean);
  const section = segments[segments.length - 1] ?? "";
  // Genre filters are "/sevenmovies/genre/{slug}".
  const isGenreFilter = segments[segments.length - 2] === "genre";

  const requestedPage =
    typeof page === "number" && Number.isFinite(page) && page >= 1
      ? Math.floor(page)
      : 1;
  const pageNum = Math.min(requestedPage, 500);

  if (isGenreFilter) {
    const ids = GENRE_IDS[section];
    if (!ids) return [];
    // Page 1 = movies, page 2+ = TV (same convention as other shelves).
    const isTv = pageNum >= 2;
    const type: MediaType = isTv ? "tv" : "movie";
    return collectDiscoverPosts(
      providerContext,
      signal,
      base,
      {
        type,
        genre: String(ids[isTv ? 1 : 0]),
        page: String(isTv ? pageNum - 1 : pageNum),
      },
      type,
      isTv ? { filter: { excludeDaily: true }, target: 12 } : undefined,
    );
  }

  const currentYear = String(new Date().getFullYear());

  switch (section) {
    case "trending": {
      // No multi-trending endpoint on the site API: interleave the
      // top movies with the top (daily-filtered) TV shows.
      const [movies, tv] = await Promise.all([
        collectDiscoverPosts(
          providerContext,
          signal,
          base,
          { type: "movie", page: String(pageNum) },
          "movie",
        ),
        collectDiscoverPosts(
          providerContext,
          signal,
          base,
          { type: "tv", page: String(pageNum) },
          "tv",
          { filter: { excludeDaily: true }, target: 10 },
        ),
      ]);
      return interleave(movies.slice(0, 10), tv.slice(0, 10));
    }
    case "popular-movies":
      return collectDiscoverPosts(
        providerContext,
        signal,
        base,
        { type: "movie", page: String(pageNum) },
        "movie",
      );
    case "new-movies":
      // Brand-new unindexed titles have no streams/downloads; require
      // a vote floor (via /api/detail) so the row surfaces
      // new-but-notable, indexed releases.
      return collectDiscoverPosts(
        providerContext,
        signal,
        base,
        { type: "movie", year: currentYear, page: String(pageNum) },
        "movie",
        { filter: { excludeDaily: true, minVotes: 150 }, target: 12 },
      );
    case "popular-tv":
      return collectDiscoverPosts(
        providerContext,
        signal,
        base,
        { type: "tv", page: String(pageNum) },
        "tv",
        { filter: { excludeDaily: true }, target: 12 },
      );
    case "new-tv":
      return collectDiscoverPosts(
        providerContext,
        signal,
        base,
        { type: "tv", year: currentYear, page: String(pageNum) },
        "tv",
        { filter: { excludeDaily: true, minVotes: 150 }, target: 12 },
      );
    case "anime":
      return collectDiscoverPosts(
        providerContext,
        signal,
        base,
        { type: "tv", genre: "16", lang: "ja", page: String(pageNum) },
        "tv",
      );
    case "kdrama":
      return collectDiscoverPosts(
        providerContext,
        signal,
        base,
        { type: "tv", lang: "ko", page: String(pageNum) },
        "tv",
        { filter: { excludeDaily: true }, target: 12 },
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
  // The site search endpoint is unpaged (single result set).
  if (typeof page === "number" && page > 1) return [];
  const base = await getApiBase(providerContext);
  const data = await apiGet<SearchResponse>(providerContext, signal, "search", {
    q: searchQuery,
  });
  const posts: Post[] = [];
  appendPosts(posts, new Set<string>(), data?.results ?? [], base);
  // Search also returns people separately — keep only movie/tv
  // results with posters.
  return posts.filter(
    (post) =>
      /\/(movie|tv)\/\d+$/.test(post.link) && post.image !== "",
  );
};
