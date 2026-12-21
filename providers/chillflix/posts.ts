import { Post, ProviderContext } from "../types";
import {
  MediaType,
  apiGet,
  getSiteBase,
  postLink,
} from "./shared";

// Chillflix catalog/search via the site API (verified live
// 2026-12-21): GET /api/browse?type=&genre=&sort=&page= and
// GET /api/search?q=. Items carry TMDB ids, a `type` field
// and genre_ids; daily-broadcast genres (News/Talk/Reality/
// Soap) are filtered in-code for TV rows. Posters are full
// URLs (wsrv.nl image proxy or TMDB-imaged) — the inner TMDB
// image is unwrapped for a clean image.tmdb.org URL.

interface BrowseItem {
  id?: number;
  title?: string;
  name?: string;
  type?: string;
  poster?: string | null;
  genre_ids?: number[];
}

interface BrowseResponse {
  results?: BrowseItem[];
  page?: number;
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

function itemKind(item: BrowseItem, fallbackType?: MediaType): MediaType | null {
  if (item.type === "movie" || item.type === "tv") return item.type;
  return fallbackType ?? null;
}

// Posters arrive as wsrv.nl proxy urls wrapping an
// image.tmdb.org url (?url=...), as direct TMDB urls, or as a
// site-relative fallback svg. Unwrap the proxy form; drop the
// fallback.
function posterImage(poster?: string | null): string {
  if (!poster || typeof poster !== "string") return "";
  if (/^https?:\/\//i.test(poster)) {
    try {
      const u = new URL(poster);
      const inner = u.searchParams.get("url");
      if (inner && /^https?:\/\/image\.tmdb\.org\//i.test(inner)) {
        return inner;
      }
    } catch {
      // not a parseable URL — use as-is
    }
    return poster;
  }
  return "";
}

function toPost(item: BrowseItem, base: string, fallbackType?: MediaType): Post | null {
  if (!item || typeof item.id !== "number" || !Number.isFinite(item.id)) {
    return null;
  }
  const kind = itemKind(item, fallbackType);
  if (!kind) return null;
  const title = (item.title || item.name || "").trim();
  if (!title) return null;
  return {
    title,
    link: postLink(base, kind, item.id),
    image: posterImage(item.poster),
  };
}

function appendPosts(
  target: Post[],
  seen: Set<string>,
  items: BrowseItem[],
  base: string,
  fallbackType?: MediaType,
  excludeDaily = false,
): void {
  for (const item of items) {
    if (
      excludeDaily &&
      Array.isArray(item.genre_ids) &&
      item.genre_ids.some((g) => EXCLUDED_GENRE_IDS.includes(g))
    ) {
      continue;
    }
    const post = toPost(item, base, fallbackType);
    if (!post || seen.has(post.link)) continue;
    seen.add(post.link);
    target.push(post);
  }
}

// Fetch browse pages until `target` posts are collected (used
// for the daily-filtered TV rows). Other rows stop after page one.
async function collectBrowsePosts(
  providerContext: ProviderContext,
  signal: AbortSignal | undefined,
  base: string,
  params: Record<string, string>,
  fallbackType?: MediaType,
  opts?: { excludeDaily?: boolean; target?: number },
): Promise<Post[]> {
  const posts: Post[] = [];
  const seen = new Set<string>();
  const target = opts?.target ?? 20;
  let page = parseInt(params.page || "1", 10);
  if (!Number.isFinite(page) || page < 1) page = 1;

  for (let attempt = 0; attempt < 3 && posts.length < target; attempt++) {
    const data = await apiGet<BrowseResponse>(providerContext, signal, "browse", {
      ...params,
      page: String(page),
    });
    const items = Array.isArray(data?.results) ? data.results : [];
    if (items.length === 0) break;
    appendPosts(posts, seen, items, base, fallbackType, opts?.excludeDaily);
    if (!opts?.excludeDaily) break;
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
    const ids = GENRE_IDS[section];
    if (!ids) return [];
    // Page 1 = movies, page 2+ = TV (same convention as other shelves).
    const isTv = pageNum >= 2;
    const type: MediaType = isTv ? "tv" : "movie";
    return collectBrowsePosts(
      providerContext,
      signal,
      base,
      {
        type,
        genre: String(ids[isTv ? 1 : 0]),
        sort: "popularity.desc",
        page: String(isTv ? pageNum - 1 : pageNum),
      },
      type,
      isTv ? { excludeDaily: true, target: 12 } : undefined,
    );
  }

  switch (section) {
    case "trending-movies":
      return collectBrowsePosts(
        providerContext,
        signal,
        base,
        { type: "movie", page: String(pageNum) },
        "movie",
      );
    case "popular-movies":
      return collectBrowsePosts(
        providerContext,
        signal,
        base,
        { type: "movie", sort: "popularity.desc", page: String(pageNum) },
        "movie",
      );
    case "toprated-movies":
      return collectBrowsePosts(
        providerContext,
        signal,
        base,
        { type: "movie", sort: "vote_average.desc", page: String(pageNum) },
        "movie",
      );
    case "new-movies":
      return collectBrowsePosts(
        providerContext,
        signal,
        base,
        { type: "movie", sort: "date.desc", page: String(pageNum) },
        "movie",
      );
    case "trending-tv":
      return collectBrowsePosts(
        providerContext,
        signal,
        base,
        { type: "tv", page: String(pageNum) },
        "tv",
        { excludeDaily: true, target: 12 },
      );
    case "popular-tv":
      return collectBrowsePosts(
        providerContext,
        signal,
        base,
        { type: "tv", sort: "popularity.desc", page: String(pageNum) },
        "tv",
        { excludeDaily: true, target: 12 },
      );
    case "toprated-tv":
      return collectBrowsePosts(
        providerContext,
        signal,
        base,
        { type: "tv", sort: "vote_average.desc", page: String(pageNum) },
        "tv",
        { excludeDaily: true, target: 12 },
      );
    case "anime":
      return collectBrowsePosts(
        providerContext,
        signal,
        base,
        { type: "tv", genre: "16", sort: "popularity.desc", page: String(pageNum) },
        "tv",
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
  const base = await getSiteBase(providerContext);
  const pageNum =
    typeof page === "number" && Number.isFinite(page) && page >= 1
      ? Math.floor(page)
      : 1;
  const data = await apiGet<BrowseResponse>(providerContext, signal, "search", {
    q: searchQuery,
    page: String(pageNum),
  });
  const posts: Post[] = [];
  appendPosts(posts, new Set<string>(), data?.results ?? [], base);
  return posts;
};
