import { Post, ProviderContext } from "../types";
import {
  MediaType,
  apiGet,
  getSiteBase,
  postLink,
  tmdbImage,
} from "./shared";

// Cuebox catalog/search via the site catalog API (verified
// live 2026-12-21):
//   GET /api/catalog/browse?kind={movies|tv|anime|trending}
//       &type={movie|tv}&sort={''|'new'|'rating'|'az'}
//       &genre={genreName}&page=&size=24
//   GET /api/catalog/search?q=&titlesOnly=1   (no pagination)
// Items carry TMDB ids, a `type`, genreIds and a slug.
// Daily-broadcast genres (News/Talk/Reality/Soap) are
// filtered in-code for TV rows.

interface CatalogItem {
  id?: number;
  type?: string;
  title?: string;
  name?: string;
  poster?: string | null;
  genreIds?: number[];
  slug?: string;
  watchHref?: string;
}

interface BrowseResponse {
  items?: CatalogItem[];
}

interface SearchResponse {
  titles?: CatalogItem[];
}

const EXCLUDED_GENRE_IDS = [10763, 10764, 10766, 10767];

// Genre names per type (the API filters by name). Slug -> [movie, tv].
const GENRE_NAMES: Record<string, [string, string]> = {
  action: ["Action", "Action & Adventure"],
  adventure: ["Adventure", "Action & Adventure"],
  animation: ["Animation", "Animation"],
  comedy: ["Comedy", "Comedy"],
  crime: ["Crime", "Crime"],
  documentary: ["Documentary", "Documentary"],
  drama: ["Drama", "Drama"],
  family: ["Family", "Family"],
  fantasy: ["Fantasy", "Sci-Fi & Fantasy"],
  history: ["History", "History"],
  horror: ["Horror", "Mystery"],
  kids: ["Family", "Kids"],
  music: ["Music", "Music"],
  mystery: ["Mystery", "Mystery"],
  romance: ["Romance", "Romance"],
  "sci-fi": ["Sci-Fi", "Sci-Fi & Fantasy"],
  thriller: ["Thriller", "Thriller"],
  war: ["War", "War & Politics"],
  western: ["Western", "Western"],
};

function itemKind(item: CatalogItem): MediaType | null {
  return item.type === "movie" || item.type === "tv" ? item.type : null;
}

function toPost(item: CatalogItem, base: string): Post | null {
  if (!item || typeof item.id !== "number" || !Number.isFinite(item.id)) {
    return null;
  }
  const kind = itemKind(item);
  if (!kind) return null;
  const title = (item.title || item.name || "").trim();
  if (!title) return null;
  let link: string;
  if (typeof item.watchHref === "string" && item.watchHref) {
    link = item.watchHref.startsWith("http")
      ? item.watchHref
      : `${base}${item.watchHref.startsWith("/") ? "" : "/"}${item.watchHref}`;
  } else {
    link = postLink(
      base,
      kind,
      item.id,
      typeof item.slug === "string" && item.slug ? item.slug : undefined,
    );
  }
  return { title, link, image: tmdbImage(item.poster, "w500") };
}

function appendPosts(
  target: Post[],
  seen: Set<string>,
  items: CatalogItem[],
  base: string,
  excludeDaily = false,
): void {
  for (const item of items) {
    if (
      excludeDaily &&
      Array.isArray(item.genreIds) &&
      item.genreIds.some((g) => EXCLUDED_GENRE_IDS.includes(g))
    ) {
      continue;
    }
    const post = toPost(item, base);
    if (!post || seen.has(post.link)) continue;
    seen.add(post.link);
    target.push(post);
  }
}

// Fetch browse pages until `target` posts are collected
// (used for the daily-filtered TV rows).
async function collectBrowsePosts(
  providerContext: ProviderContext,
  signal: AbortSignal | undefined,
  base: string,
  params: Record<string, string>,
  startPage: number,
  opts?: { excludeDaily?: boolean; target?: number },
): Promise<Post[]> {
  const posts: Post[] = [];
  const seen = new Set<string>();
  const target = opts?.target ?? 20;
  let page = startPage;

  for (let attempt = 0; attempt < 3 && posts.length < target; attempt++) {
    const data = await apiGet<BrowseResponse>(
      providerContext,
      signal,
      "browse",
      { ...params, size: "24", page: String(page) },
    );
    const items = Array.isArray(data?.items) ? data.items : [];
    if (items.length === 0) break;
    appendPosts(posts, seen, items, base, opts?.excludeDaily);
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
    const names = GENRE_NAMES[section];
    if (!names) return [];
    // Page 1 = movies, page 2+ = TV (same convention as other shelves).
    const isTv = pageNum >= 2;
    return collectBrowsePosts(
      providerContext,
      signal,
      base,
      {
        kind: isTv ? "tv" : "movies",
        genre: names[isTv ? 1 : 0],
      },
      isTv ? pageNum - 1 : pageNum,
      isTv ? { excludeDaily: true, target: 12 } : undefined,
    );
  }

  switch (section) {
    case "trending-movies":
      return collectBrowsePosts(
        providerContext, signal, base,
        { kind: "trending", type: "movie" }, pageNum,
      );
    case "popular-movies":
      return collectBrowsePosts(
        providerContext, signal, base, { kind: "movies" }, pageNum,
      );
    case "toprated-movies":
      return collectBrowsePosts(
        providerContext, signal, base,
        { kind: "movies", sort: "rating" }, pageNum,
      );
    case "new-movies":
      return collectBrowsePosts(
        providerContext, signal, base,
        { kind: "movies", sort: "new" }, pageNum,
      );
    case "trending-tv":
      return collectBrowsePosts(
        providerContext, signal, base,
        { kind: "trending", type: "tv" }, pageNum,
        { excludeDaily: true, target: 12 },
      );
    case "popular-tv":
      return collectBrowsePosts(
        providerContext, signal, base, { kind: "tv" }, pageNum,
        { excludeDaily: true, target: 12 },
      );
    case "toprated-tv":
      return collectBrowsePosts(
        providerContext, signal, base,
        { kind: "tv", sort: "rating" }, pageNum,
        { excludeDaily: true, target: 12 },
      );
    case "anime":
      return collectBrowsePosts(
        providerContext, signal, base, { kind: "anime" }, pageNum,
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
  // The site search API has no pagination (page is ignored
  // server-side); only the first page has results.
  if (pageNum > 1) return [];
  const base = await getSiteBase(providerContext);
  const data = await apiGet<SearchResponse>(providerContext, signal, "search", {
    q: searchQuery,
    titlesOnly: "1",
  });
  const posts: Post[] = [];
  appendPosts(posts, new Set<string>(), data?.titles ?? [], base);
  return posts;
};
