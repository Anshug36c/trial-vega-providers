import { Post, ProviderContext } from "../types";
import {
  MediaType,
  apiGet,
  getSiteBase,
  postLink,
  tmdbGet,
  tmdbImage,
} from "./shared";

// Nexa catalog/search (verified live 2026-12-21):
// - Rail shelves come from the site backend
//   (GET /v1/rail?id={railId}&page=; items carry TMDB
//   refs + full poster urls).
// - Anime + genre shelves and search are TMDB-direct
//   (the backend exposes no search endpoint; items are
//   TMDB ids, daily genres filtered in-code).
// Post links use /watch/tmdb-movie/{id} and
// /watch/tmdb-tv/{id}.

interface TmdbItem {
  id?: number;
  title?: string;
  name?: string;
  poster_path?: string | null;
  genre_ids?: number[];
  media_type?: string;
}

interface TmdbListResponse {
  results?: TmdbItem[];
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


interface RailRef {
  source?: string;
  type?: string;
  id?: number;
}

interface RailMedia {
  id?: number;
  type?: string;
  title?: string;
  name?: string;
  poster?: string | null;
}

interface RailItem {
  ref?: RailRef;
  kind?: string;
  media?: RailMedia;
}

interface RailResponse {
  items?: RailItem[];
}

async function railPosts(
  providerContext: ProviderContext,
  signal: AbortSignal,
  base: string,
  railId: string,
  page: number,
): Promise<Post[]> {
  const toPosts = (items: RailItem[] | undefined): Post[] => {
    const posts: Post[] = [];
    const seen = new Set<string>();
    for (const item of items ?? []) {
      const ref = item?.ref;
      const media = item?.media;
      // Rails also carry AniList items; only TMDB items map
      // onto watch routes here.
      if (!ref || ref.source !== "tmdb") continue;
      const kind: MediaType | null =
        ref.type === "movie" || ref.type === "tv" ? ref.type : null;
      const id = typeof ref.id === "number" ? ref.id : media?.id;
      if (!kind || typeof id !== "number" || !Number.isFinite(id)) continue;
      const title = (media?.title || media?.name || "").trim();
      if (!title) continue;
      const link = postLink(base, kind, id);
      if (seen.has(link)) continue;
      seen.add(link);
      posts.push({
        title,
        link,
        image: typeof media?.poster === "string" ? media.poster : "",
      });
    }
    return posts.slice(0, 20);
  };

  try {
    const data = await apiGet<RailResponse>(
      providerContext,
      signal,
      "rail",
      { id: railId, page: String(page) },
    );
    return toPosts(data?.items);
  } catch {
    // Rails without a "more" page 404 on /v1/rail; their
    // first (only) page is embedded in /v1/home.
    if (page !== 1) return [];
    const home = await apiGet<{ rails?: Array<{ id?: string; items?: RailItem[] }> }>(
      providerContext,
      signal,
      "home",
      { anilistShare: "0" },
    ).catch(() => null);
    const rail = (home?.rails ?? []).find((r) => r?.id === railId);
    return toPosts(rail?.items);
  }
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
      return tmdbPosts(
        providerContext, signal, base, "discover/movie",
        { with_genres: String(ids[0]), sort_by: "popularity.desc" },
        "movie", pageNum,
      );
    }
    return tmdbPosts(
      providerContext, signal, base, "discover/tv",
      { with_genres: String(ids[1]), sort_by: "popularity.desc" },
      "tv", pageNum - 1, true,
    );
  }

  switch (section) {
    case "trending-movies":
      return tmdbPosts(
        providerContext, signal, base, "trending/movie/day", {}, "movie", pageNum,
      );
    case "popular-movies":
      return tmdbPosts(
        providerContext, signal, base, "movie/popular", {}, "movie", pageNum,
      );
    case "toprated-movies":
      return tmdbPosts(
        providerContext, signal, base, "movie/top_rated", {}, "movie", pageNum,
      );
    case "new-movies":
      return tmdbPosts(
        providerContext, signal, base, "movie/now_playing", {}, "movie", pageNum,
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
      return tmdbPosts(
        providerContext, signal, base, "discover/tv",
        {
          with_genres: "16",
          with_original_language: "ja",
          sort_by: "popularity.desc",
        },
        "tv", pageNum,
      );
    default:
      if (segments[segments.length - 2] === "rail") {
        return railPosts(providerContext, signal, base, section, pageNum);
      }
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
  const data = await tmdbGet<TmdbListResponse>(
    providerContext,
    signal,
    "search/multi",
    { query: searchQuery, page: String(pageNum), include_adult: "false" },
  );
  const posts: Post[] = [];
  const seen = new Set<string>();
  for (const item of data?.results ?? []) {
    if (!item || typeof item.id !== "number" || !Number.isFinite(item.id)) {
      continue;
    }
    const kind: MediaType | null =
      item.media_type === "movie"
        ? "movie"
        : item.media_type === "tv"
          ? "tv"
          : item.title
            ? "movie"
            : item.name
              ? "tv"
              : null;
    if (!kind) continue;
    const title = (item.title || item.name || "").trim();
    if (!title) continue;
    const link = postLink(base, kind, item.id);
    if (seen.has(link)) continue;
    seen.add(link);
    posts.push({
      title,
      link,
      image: tmdbImage(item.poster_path, "w500"),
    });
  }
  return posts;
};
