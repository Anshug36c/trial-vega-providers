import { Post, ProviderContext } from "../types";
import {
  MediaType,
  decodeHtmlEntities,
  getSiteBase,
  postLink,
  tmdbGet,
  tmdbImage,
} from "./shared";

// Cinetaro catalog/search (verified live 2026-12-21):
// - Server-rendered PHP site (no JSON API). List
//   pages carry flw-item cards linking
//   /details/{id}?m (movie) or ?tv (tv):
//   /movie/movie, /movie/most-popular,
//   /movie/top-rated, /movie/tv-series,
//   /genre/{slug}, /search?keyword= — all page
//   via ?page=N. Movie pages carry a few ?tv
//   sidebar cards (filtered out here); genre
//   pages are movie-heavy, so TV genre shelves
//   scan several pages.
// - Home shelves (Trending / Latest Releases) are
//   parsed by heading slice.
// Post links use /movie/{id} and /tv/{id}.

const USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";

const GENRE_SLUGS = new Set([
  "action",
  "adventure",
  "animation",
  "comedy",
  "crime",
  "documentary",
  "drama",
  "family",
  "fantasy",
  "history",
  "horror",
  "kids",
  "music",
  "mystery",
  "romance",
  "sci-fi",
  "thriller",
  "war",
  "western",
]);

async function fetchHtml(
  providerContext: ProviderContext,
  signal: AbortSignal | undefined,
  url: string,
): Promise<string> {
  void providerContext;
  const res = await fetch(url, {
    headers: { "User-Agent": USER_AGENT, Referer: "https://cinetaro.mov/" },
    signal,
  });
  if (!res.ok) {
    throw new Error(`Cinetaro: HTTP ${res.status} for ${url}`);
  }
  return res.text();
}

function parseItems(
  html: string,
  base: string,
  kindFilter: MediaType | null,
): Post[] {
  const posts: Post[] = [];
  const seen = new Set<string>();
  const blocks = html.split("flw-item").slice(1);
  for (const block of blocks) {
    const linkMatch = block.match(/href="\/details\/(\d+)\?(m|tv)"/);
    if (!linkMatch) continue;
    const kind: MediaType = linkMatch[2] === "m" ? "movie" : "tv";
    if (kindFilter && kind !== kindFilter) continue;
    const id = linkMatch[1];
    const link = postLink(base, kind, Number(id));
    if (seen.has(link)) continue;

    const titleRaw =
      block.match(/dynamic-name"[^>]*>([^<]+)</)?.[1] ||
      block.match(/film-poster-ahref"[^>]*title="([^"]+)"/)?.[1] ||
      block.match(/<img[^>]+alt="([^"]+)"/)?.[1] ||
      "";
    const title = decodeHtmlEntities(titleRaw).replace(/\s+/g, " ").trim();
    if (!title) continue;

    const imgRaw =
      block.match(/data-src="([^"]+)"/)?.[1] ||
      block.match(/film-poster-img[^>]+src="([^"]+)"/)?.[1] ||
      "";
    const image = imgRaw && !imgRaw.includes("no_poster") ? imgRaw : "";

    seen.add(link);
    posts.push({ title, link, image });
  }
  return posts;
}

// Numeric TMDB genre ids per slug (movie, tv) —
// used only as a fallback when the SSR genre
// pages carry no items of the requested kind
// (genre pages are movie-heavy; TV rows are
// sparse to absent).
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

const EXCLUDED_GENRE_IDS = [10763, 10764, 10766, 10767];

interface TmdbDiscoverItem {
  id?: number;
  title?: string;
  name?: string;
  poster_path?: string | null;
  genre_ids?: number[];
}

interface TmdbDiscoverResponse {
  results?: TmdbDiscoverItem[];
}

async function tmdbGenrePosts(
  providerContext: ProviderContext,
  signal: AbortSignal | undefined,
  base: string,
  kind: MediaType,
  slug: string,
  skip: number,
): Promise<Post[]> {
  const ids = GENRE_IDS[slug];
  if (!ids) return [];
  const genreId = kind === "movie" ? ids[0] : ids[1];
  const posts: Post[] = [];
  const seen = new Set<string>();
  const target = skip + 20;
  for (let page = 1; page <= 4 && posts.length < target; page++) {
    const data = await tmdbGet<TmdbDiscoverResponse>(
      providerContext,
      signal,
      `discover/${kind}`,
      { with_genres: String(genreId), page: String(page) },
    );
    const items = Array.isArray(data?.results) ? data.results : [];
    if (items.length === 0) break;
    for (const item of items) {
      if (typeof item?.id !== "number" || !Number.isFinite(item.id)) continue;
      if (
        kind === "tv" &&
        Array.isArray(item.genre_ids) &&
        item.genre_ids.some((g) => EXCLUDED_GENRE_IDS.includes(g))
      ) {
        continue;
      }
      const title = (item.title || item.name || "").trim();
      if (!title) continue;
      const link = postLink(base, kind, item.id);
      if (seen.has(link)) continue;
      seen.add(link);
      posts.push({ title, link, image: tmdbImage(item.poster_path, "w500") });
    }
  }
  return posts.slice(skip, skip + 20);
}

async function listPage(
  providerContext: ProviderContext,
  signal: AbortSignal | undefined,
  base: string,
  path: string,
  kind: MediaType,
): Promise<Post[]> {
  const html = await fetchHtml(providerContext, signal, `${base}${path}`);
  return parseItems(html, base, kind);
}

// Scan successive list pages collecting filtered
// posts until skip+20 reached (or maxPages hit).
async function scanList(
  providerContext: ProviderContext,
  signal: AbortSignal | undefined,
  base: string,
  pathForPage: (page: number) => string,
  kind: MediaType,
  skip: number,
  maxPages: number,
): Promise<Post[]> {
  const posts: Post[] = [];
  const seen = new Set<string>();
  const target = skip + 20;
  for (let page = 1; page <= maxPages && posts.length < target; page++) {
    const pagePosts = await listPage(
      providerContext, signal, base, pathForPage(page), kind,
    );
    for (const post of pagePosts) {
      if (seen.has(post.link)) continue;
      seen.add(post.link);
      posts.push(post);
    }
  }
  return posts.slice(skip, skip + 20);
}

async function homeSectionPosts(
  providerContext: ProviderContext,
  signal: AbortSignal | undefined,
  base: string,
  heading: string,
  kind: MediaType,
): Promise<Post[]> {
  const html = await fetchHtml(providerContext, signal, `${base}/home`);
  const marker = `cat-heading">${heading}<`;
  const start = html.indexOf(marker);
  if (start < 0) return [];
  const rest = html.slice(start);
  const next = rest.indexOf("block_area-header", 20);
  const slice = next > 0 ? rest.slice(0, next) : rest.slice(0, 60000);
  return parseItems(slice, base, kind);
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
    if (!GENRE_SLUGS.has(section)) return [];
    // Page 1 = movies, page 2+ = TV. SSR genre
    // pages are movie-heavy (TV rows sparse), so
    // an empty scan falls back to TMDB-direct.
    if (pageNum < 2) {
      const posts = await scanList(
        providerContext, signal, base,
        (p) => `/genre/${section}?page=${p}`,
        "movie", 0, 3,
      );
      if (posts.length > 0) return posts;
      return tmdbGenrePosts(
        providerContext, signal, base, "movie", section, 0,
      );
    }
    const skip = (pageNum - 2) * 20;
    const posts = await scanList(
      providerContext, signal, base,
      (p) => `/genre/${section}?page=${p}`,
      "tv", skip, 8,
    );
    if (posts.length > 0) return posts;
    return tmdbGenrePosts(
      providerContext, signal, base, "tv", section, skip,
    );
  }

  switch (section) {
    case "trending-movies": {
      const posts = await homeSectionPosts(
        providerContext, signal, base, "Trending", "movie",
      );
      if (posts.length >= 10) return posts.slice(0, 20);
      return listPage(
        providerContext, signal, base,
        `/movie/most-popular?page=${pageNum}`, "movie",
      );
    }
    case "popular-movies":
      return listPage(
        providerContext, signal, base,
        `/movie/most-popular?page=${pageNum + 1}`, "movie",
      );
    case "toprated-movies":
      return listPage(
        providerContext, signal, base,
        `/movie/top-rated?page=${pageNum}`, "movie",
      );
    case "new-movies": {
      const posts = await homeSectionPosts(
        providerContext, signal, base, "Latest Releases", "movie",
      );
      if (posts.length >= 10) return posts.slice(0, 20);
      return listPage(
        providerContext, signal, base,
        `/movie/movie?page=${pageNum + 2}`, "movie",
      );
    }
    case "trending-tv": {
      const posts = await homeSectionPosts(
        providerContext, signal, base, "Trending", "tv",
      );
      if (posts.length >= 5) return posts.slice(0, 20);
      return listPage(
        providerContext, signal, base,
        `/movie/tv-series?page=${pageNum}`, "tv",
      );
    }
    case "popular-tv":
      return listPage(
        providerContext, signal, base,
        `/movie/tv-series?page=${pageNum + 1}`, "tv",
      );
    case "toprated-tv":
      return listPage(
        providerContext, signal, base,
        `/movie/tv-series?page=${pageNum + 2}`, "tv",
      );
    case "anime":
      return scanList(
        providerContext, signal, base,
        (p) => `/genre/animation?page=${p}`,
        "tv", (pageNum - 1) * 20, 8,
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
  const html = await fetchHtml(
    providerContext,
    signal,
    `${base}/search?keyword=${encodeURIComponent(searchQuery)}&page=${pageNum}`,
  );
  return parseItems(html, base, null);
};
