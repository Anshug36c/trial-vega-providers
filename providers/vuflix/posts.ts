import { Post, ProviderContext } from "../types";
import {
  MediaType,
  apiGet,
  decodeHtmlEntities,
  getSiteBase,
} from "./shared";

// Vuflix catalog rows come from the site's SSR browse pages
// (verified live 2026-12-21): /movies, /tv-series, /top-imdb
// and /anime render 20 cards per page as
//   <div class="movie-item media-card" data-id="{tmdbId}"
//        data-type="{movie|tv}"> ... <a class="item-poster"
//        href="{base}/{movie|tv}/{slug}/{id}" aria-label="{title}">
//        <img ... data-src="{poster}">
// Pagination is ?page=N; the filter form uses TMDB-style
// params (sort_by=popularity.desc|vote_average.desc|
// primary_release_date.desc|first_air_date.desc and
// with_genres[]={tmdbGenreId}). Search uses the site API
// GET /api/search?q=&type=all&page=.

interface SearchItem {
  id?: number;
  type?: string;
  title?: string;
  name?: string;
  poster?: string | null;
  url?: string;
}

interface SearchResponse {
  results?: SearchItem[];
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

async function fetchPageText(
  providerContext: ProviderContext,
  signal: AbortSignal | undefined,
  url: string,
): Promise<string> {
  const { data } = await providerContext.axios.get<string>(url, {
    headers: {
      ...providerContext.commonHeaders,
      Referer: `${url.split("/").slice(0, 3).join("/")}/`,
      Accept: "text/html,application/xhtml+xml",
    },
    signal,
    timeout: 30000,
    transformResponse: [(d: unknown) => d],
  });
  return typeof data === "string" ? data : String(data ?? "");
}

const CARD_RE =
  /data-id="(\d+)" data-type="(movie|tv)"[\s\S]{0,800}?href="(https?:\/\/[^"]+\/(?:movie|tv)\/[^"]*)"[^>]*aria-label="([^"]*)"[\s\S]{0,1200}?data-src="(https?:\/\/[^"]+)"/g;

function parseSsrPosts(html: string): Post[] {
  const posts: Post[] = [];
  const seen = new Set<string>();
  for (const m of html.matchAll(CARD_RE)) {
    const link = m[3];
    const title = decodeHtmlEntities(m[4]).trim();
    if (!link || !title || seen.has(link)) continue;
    seen.add(link);
    posts.push({ title, link, image: m[5] });
  }
  return posts.slice(0, 20);
}

async function browsePosts(
  providerContext: ProviderContext,
  signal: AbortSignal,
  base: string,
  path: string,
  params: Record<string, string>,
  page: number,
): Promise<Post[]> {
  const finalParams: Record<string, string> = { ...params, page: String(page) };
  const query = new URLSearchParams(finalParams).toString();
  const url = `${base}${path}?${query}`;
  const html = await fetchPageText(providerContext, signal, url);
  return parseSsrPosts(html);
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
    return browsePosts(
      providerContext,
      signal,
      base,
      isTv ? "/tv-series" : "/movies",
      {
        "with_genres[]": String(ids[isTv ? 1 : 0]),
        sort_by: "popularity.desc",
      },
      isTv ? pageNum - 1 : pageNum,
    );
  }

  switch (section) {
    case "trending-movies":
      return browsePosts(providerContext, signal, base, "/movies", {}, pageNum);
    case "popular-movies":
      return browsePosts(
        providerContext,
        signal,
        base,
        "/movies",
        { sort_by: "popularity.desc" },
        pageNum,
      );
    case "toprated-movies":
      return browsePosts(providerContext, signal, base, "/top-imdb", {}, pageNum);
    case "new-movies":
      return browsePosts(
        providerContext,
        signal,
        base,
        "/movies",
        { sort_by: "primary_release_date.desc" },
        pageNum,
      );
    case "trending-tv":
      return browsePosts(providerContext, signal, base, "/tv-series", {}, pageNum);
    case "popular-tv":
      return browsePosts(
        providerContext,
        signal,
        base,
        "/tv-series",
        { sort_by: "popularity.desc" },
        pageNum,
      );
    case "toprated-tv":
      return browsePosts(
        providerContext,
        signal,
        base,
        "/top-imdb",
        { type: "tv" },
        pageNum,
      );
    case "anime":
      return browsePosts(providerContext, signal, base, "/anime", {}, pageNum);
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
  const data = await apiGet<SearchResponse>(providerContext, signal, "search", {
    q: searchQuery,
    type: "all",
    page: String(pageNum),
  });
  const posts: Post[] = [];
  const seen = new Set<string>();
  for (const item of data?.results ?? []) {
    if (!item || typeof item.id !== "number" || !Number.isFinite(item.id)) {
      continue;
    }
    const kind: MediaType | null =
      item.type === "movie" || item.type === "tv" ? item.type : null;
    if (!kind) continue;
    const title = (item.title || item.name || "").trim();
    if (!title) continue;
    const link =
      typeof item.url === "string" && item.url
        ? item.url.startsWith("http")
          ? item.url
          : `${base}${item.url.startsWith("/") ? "" : "/"}${item.url}`
        : `${base}/${kind}/${item.id}`;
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
