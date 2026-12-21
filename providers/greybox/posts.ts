import { Post, ProviderContext } from "../types";
import {
  MediaType,
  decodeHtmlEntities,
  getSiteBase,
  postLink,
  tmdbGet,
  tmdbImage,
} from "./shared";

// GreyBox catalog/search (verified live 2026-12-21):
// - Server-rendered Next.js. List pages carry
//   gx-card cards (data-id/data-type, title in
//   .gx-card-title, TMDB w342 poster):
//   /movies, /movies/top-rated, /tv, /anime —
//   all page via ?page=N (20/page). Home shelves
//   (Trending Now / Popular Movies / Top Rated
//   Movies / Award Winning Movies) are parsed by
//   heading slice. No genre pages exist
//   (?genre= ignored) — genre shelves use
//   TMDB-direct discover as fallback.
// - Search is JSON: GET /api/search?q=&page= ->
//   {results:[{id,mediaType,title,posterPath,...}]}.
// Post links use /movie/{id} and /tv/{id}.

const USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";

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

async function fetchHtml(
  providerContext: ProviderContext,
  signal: AbortSignal | undefined,
  url: string,
): Promise<string> {
  void providerContext;
  const res = await fetch(url, {
    headers: { "User-Agent": USER_AGENT, Referer: "https://www.greyboxtv.stream/" },
    signal,
  });
  if (!res.ok) {
    throw new Error(`GreyBox: HTTP ${res.status} for ${url}`);
  }
  return res.text();
}

function parseCards(
  html: string,
  base: string,
  kindFilter: MediaType | null,
): Post[] {
  const posts: Post[] = [];
  const seen = new Set<string>();
  const blocks = html.split('class="card gx-card"').slice(1);
  for (const block of blocks) {
    const m = block.match(/data-id="(\d+)" data-type="(movie|tv)"/);
    if (!m) continue;
    const kind: MediaType = m[2] === "movie" ? "movie" : "tv";
    if (kindFilter && kind !== kindFilter) continue;
    const link = postLink(base, kind, Number(m[1]));
    if (seen.has(link)) continue;

    const titleRaw =
      block.match(/gx-card-title">([^<]+)</)?.[1] ||
      block.match(/<img[^>]+alt="([^"]+)"/)?.[1] ||
      "";
    const title = decodeHtmlEntities(titleRaw).replace(/\s+/g, " ").trim();
    if (!title) continue;

    const imgRaw = block.match(/gx-card-img"[^>]*src="([^"]+)"/)?.[1] || "";
    const image = imgRaw ? imgRaw.replace("/t/p/w342/", "/t/p/w500/") : "";

    seen.add(link);
    posts.push({ title, link, image });
  }
  return posts;
}

async function listPage(
  providerContext: ProviderContext,
  signal: AbortSignal | undefined,
  base: string,
  path: string,
  kind: MediaType,
): Promise<Post[]> {
  const html = await fetchHtml(providerContext, signal, `${base}${path}`);
  return parseCards(html, base, kind).slice(0, 20);
}

async function homeSectionPosts(
  providerContext: ProviderContext,
  signal: AbortSignal | undefined,
  base: string,
  heading: string,
  kind: MediaType,
): Promise<Post[]> {
  const html = await fetchHtml(providerContext, signal, `${base}/`);
  const marker = `gx-shelf-title"[^>]*>${heading}</h2>`;
  const m = html.match(new RegExp(marker));
  if (!m || typeof m.index !== "number") return [];
  const rest = html.slice(m.index);
  const end = rest.indexOf("</section>");
  const slice = end > 0 ? rest.slice(0, end) : rest.slice(0, 80000);
  return parseCards(slice, base, kind);
}

// TMDB-direct genre fallback (no SSR genre pages).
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
    if (!GENRE_IDS[section]) return [];
    // Page 1 = movies, page 2+ = TV.
    if (pageNum < 2) {
      return tmdbGenrePosts(
        providerContext, signal, base, "movie", section, 0,
      );
    }
    return tmdbGenrePosts(
      providerContext, signal, base, "tv", section, (pageNum - 2) * 20,
    );
  }

  switch (section) {
    case "trending-movies": {
      const posts = await homeSectionPosts(
        providerContext, signal, base, "Trending Now", "movie",
      );
      if (posts.length >= 10) return posts.slice(0, 20);
      return listPage(providerContext, signal, base, "/movies", "movie");
    }
    case "popular-movies": {
      const posts = await homeSectionPosts(
        providerContext, signal, base, "Popular Movies", "movie",
      );
      if (posts.length >= 10) return posts.slice(0, 20);
      return listPage(
        providerContext, signal, base, `/movies?page=${pageNum + 1}`, "movie",
      );
    }
    case "toprated-movies":
      return listPage(
        providerContext, signal, base,
        `/movies/top-rated?page=${pageNum}`, "movie",
      );
    case "new-movies":
      return listPage(
        providerContext, signal, base,
        `/movies?page=${pageNum + 2}`, "movie",
      );
    case "trending-tv":
      return listPage(
        providerContext, signal, base, `/tv?page=${pageNum}`, "tv",
      );
    case "popular-tv":
      return listPage(
        providerContext, signal, base, `/tv?page=${pageNum + 1}`, "tv",
      );
    case "toprated-tv":
      return listPage(
        providerContext, signal, base, `/tv?page=${pageNum + 2}`, "tv",
      );
    case "anime":
      return listPage(
        providerContext, signal, base, `/anime?page=${pageNum}`, "tv",
      );
    default:
      return [];
  }
};

interface SearchItem {
  id?: number;
  mediaType?: string;
  title?: string;
  posterPath?: string;
}

interface SearchResponse {
  results?: SearchItem[];
}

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
  const res = await fetch(
    `${base}/api/search?q=${encodeURIComponent(searchQuery)}&page=${pageNum}`,
    {
      headers: {
        "User-Agent": USER_AGENT,
        Referer: `${base}/`,
        Accept: "application/json",
      },
      signal,
    },
  );
  if (!res.ok) {
    throw new Error(`GreyBox: HTTP ${res.status} for search`);
  }
  const data = (await res.json()) as SearchResponse;
  const posts: Post[] = [];
  const seen = new Set<string>();
  for (const item of data?.results ?? []) {
    if (!item || typeof item.id !== "number" || !Number.isFinite(item.id)) {
      continue;
    }
    const kind: MediaType | null =
      item.mediaType === "movie"
        ? "movie"
        : item.mediaType === "tv"
          ? "tv"
          : null;
    if (!kind) continue;
    const title = (item.title || "").trim();
    if (!title) continue;
    const link = postLink(base, kind, item.id);
    if (seen.has(link)) continue;
    seen.add(link);
    const poster = item.posterPath || "";
    posts.push({
      title,
      link,
      image: poster.startsWith("http")
        ? poster
        : tmdbImage(poster, "w500"),
    });
  }
  return posts;
};
