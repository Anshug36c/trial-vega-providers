import { Post, ProviderContext } from "../types";
import {
  MediaType,
  apiGet,
  decodeHtmlEntities,
  getSiteBase,
  postLink,
  tmdbGet,
  tmdbImage,
} from "./shared";

// Reelix catalog/search (verified live 2026-12-21):
// - Movie rows + Anime come from the site's SSR browse
//   pages (/movies?sort=popular|rating|newest&genre={id}
//   &page=, /anime), parsed from media-card articles
//   (data-type/data-id/data-title/data-poster).
// - TV rows (trending/popular/top-rated + genre page 2+)
//   come from TMDB directly so daily-broadcast genres
//   (News/Talk/Reality/Soap) can be filtered in-code —
//   the SSR /tv page leads with such shows.
// - Search uses the site API GET /api/search?q=
//   -> { titles: [...] } (no pagination).
// Post links use numeric watch routes (/watch/{type}/{id}),
// which the site serves directly.

interface TmdbItem {
  id?: number;
  title?: string;
  name?: string;
  poster_path?: string | null;
  genre_ids?: number[];
}

interface TmdbListResponse {
  results?: TmdbItem[];
}

interface SearchItem {
  id?: number;
  type?: string;
  title?: string;
  name?: string;
  poster?: string | null;
}

interface SearchResponse {
  titles?: SearchItem[];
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

async function fetchPageText(
  providerContext: ProviderContext,
  signal: AbortSignal | undefined,
  url: string,
  base: string,
): Promise<string> {
  const { data } = await providerContext.axios.get<string>(url, {
    headers: {
      ...providerContext.commonHeaders,
      Referer: `${base}/`,
      Accept: "text/html,application/xhtml+xml",
    },
    signal,
    timeout: 30000,
    transformResponse: [(d: unknown) => d],
  });
  return typeof data === "string" ? data : String(data ?? "");
}

const CARD_RE =
  /data-type="(movie|tv)" data-id="(\d+)" data-title="([^"]*)"[\s\S]{0,500}?data-poster="([^"]*)"/g;

function parseSsrPosts(html: string, base: string): Post[] {
  const posts: Post[] = [];
  const seen = new Set<string>();
  for (const m of html.matchAll(CARD_RE)) {
    const kind = m[1] as MediaType;
    const id = Number(m[2]);
    const title = decodeHtmlEntities(m[3]).trim();
    if (!Number.isFinite(id) || !title) continue;
    const link = postLink(base, kind, id);
    if (seen.has(link)) continue;
    seen.add(link);
    posts.push({ title, link, image: m[4] || "" });
  }
  return posts.slice(0, 20);
}

async function ssrPosts(
  providerContext: ProviderContext,
  signal: AbortSignal,
  base: string,
  path: string,
  params: Record<string, string>,
  page: number,
): Promise<Post[]> {
  const query = new URLSearchParams({
    ...params,
    page: String(page),
  }).toString();
  const html = await fetchPageText(
    providerContext,
    signal,
    `${base}${path}?${query}`,
    base,
  );
  return parseSsrPosts(html, base);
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

async function tmdbPosts(
  providerContext: ProviderContext,
  signal: AbortSignal | undefined,
  base: string,
  tmdbPath: string,
  params: Record<string, string>,
  kind: MediaType,
  startPage: number,
  excludeDaily = false,
): Promise<Post[]> {
  const posts: Post[] = [];
  const seen = new Set<string>();
  const target = excludeDaily ? 12 : 20;
  let page = startPage;

  for (let attempt = 0; attempt < 3 && posts.length < target; attempt++) {
    const data = await tmdbGet<TmdbListResponse>(
      providerContext,
      signal,
      tmdbPath,
      { ...params, page: String(page) },
    );
    const items = Array.isArray(data?.results) ? data.results : [];
    if (items.length === 0) break;
    for (const item of items) {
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
    if (!excludeDaily) break;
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
    // Page 1 = movies (SSR), page 2+ = TV (TMDB, daily-filtered).
    if (pageNum < 2) {
      return ssrPosts(
        providerContext,
        signal,
        base,
        "/movies",
        { genre: String(ids[0]), sort: "popular" },
        pageNum,
      );
    }
    return tmdbPosts(
      providerContext,
      signal,
      base,
      "discover/tv",
      { with_genres: String(ids[1]), sort_by: "popularity.desc" },
      "tv",
      pageNum - 1,
      true,
    );
  }

  switch (section) {
    case "trending-movies":
      return tmdbPosts(
        providerContext, signal, base, "trending/movie/day", {}, "movie", pageNum,
      );
    case "popular-movies":
      return ssrPosts(
        providerContext, signal, base, "/movies", { sort: "popular" }, pageNum,
      );
    case "toprated-movies":
      return ssrPosts(
        providerContext, signal, base, "/movies", { sort: "rating" }, pageNum,
      );
    case "new-movies":
      return ssrPosts(
        providerContext, signal, base, "/movies", { sort: "newest" }, pageNum,
      );
    case "trending-tv":
      return tmdbPosts(
        providerContext, signal, base, "trending/tv/day", {}, "tv", pageNum, true,
      );
    case "popular-tv":
      return tmdbPosts(
        providerContext, signal, base, "tv/popular", {}, "tv", pageNum, true,
      );
    case "toprated-tv":
      return tmdbPosts(
        providerContext, signal, base, "tv/top_rated", {}, "tv", pageNum, true,
      );
    case "anime":
      return ssrPosts(providerContext, signal, base, "/anime", {}, pageNum);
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
  // Site search API has no pagination; only page 1 has results.
  if (pageNum > 1) return [];
  const base = await getSiteBase(providerContext);
  const data = await apiGet<SearchResponse>(providerContext, signal, "search", {
    q: searchQuery,
  });
  const posts: Post[] = [];
  const seen = new Set<string>();
  for (const item of data?.titles ?? []) {
    if (!item || typeof item.id !== "number" || !Number.isFinite(item.id)) {
      continue;
    }
    const kind: MediaType | null =
      item.type === "movie" || item.type === "tv" ? item.type : null;
    if (!kind) continue;
    const title = (item.title || item.name || "").trim();
    if (!title) continue;
    const link = postLink(base, kind, item.id);
    if (seen.has(link)) continue;
    seen.add(link);
    posts.push({
      title,
      link,
      image: typeof item.poster === "string" ? item.poster : "",
    });
  }
  return posts;
};
