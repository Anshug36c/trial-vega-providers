import { Post, ProviderContext } from "../types";
import { MediaType, tmdbGet } from "./shared";

// Racz home rows + genre shelves + search via its TMDB proxy
// (`GET https://db.wecollege.net/3/{path}`, verified live 2026-12-21):
//   trending/all/day, discover/movie, discover/tv, search/multi.
// TMDB-shaped responses: {results, total_pages} with title/name,
// poster_path, media_type (in multi/trending only).

const TMDB_IMG = "https://image.tmdb.org/t/p/w342";

interface ApiItem {
  id?: number;
  media_type?: string;
  title?: string;
  name?: string;
  poster_path?: string | null;
  genre_ids?: number[];
}

// TMDB genres for daily News bulletins, Talk shows and Reality
// (incl. daily variety strips with hundreds of episodes). The Racz
// city backends return 500 "No streams available" for these daily
// episodes (verified live for How Do You Play? S1E327 across all 18
// servers), so they are filtered out of catalog/search posts.
// Direct meta links to such titles still resolve streams normally.
const EXCLUDED_GENRE_IDS = [10763, 10764, 10767];

interface PagedResponse {
  results?: ApiItem[];
  total_pages?: number;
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

function toPost(item: ApiItem, fallbackType?: MediaType): Post | null {
  if (!item || typeof item.id !== "number" || !Number.isFinite(item.id)) {
    return null;
  }
  if (
    Array.isArray(item.genre_ids) &&
    item.genre_ids.some((g) => EXCLUDED_GENRE_IDS.includes(g))
  ) {
    return null;
  }
  const kind: MediaType =
    item.media_type === "tv" || item.media_type === "movie"
      ? item.media_type
      : fallbackType ?? "movie";
  const title = (item.title || item.name || "").trim();
  if (!title) return null;
  if (item.poster_path && typeof item.poster_path !== "string") return null;
  const image = item.poster_path
    ? item.poster_path.startsWith("http")
      ? item.poster_path
      : `${TMDB_IMG}${item.poster_path.startsWith("/") ? "" : "/"}${item.poster_path}`
    : "";
  return {
    title,
    link: `https://www.racz.to/${kind}/${item.id}`,
    image,
  };
}

function toPosts(
  items: ApiItem[] | undefined,
  fallbackType?: MediaType,
): Post[] {
  if (!Array.isArray(items)) return [];
  const seen = new Set<string>();
  const posts: Post[] = [];
  for (const item of items) {
    const post = toPost(item, fallbackType);
    if (!post || seen.has(post.link)) continue;
    seen.add(post.link);
    posts.push(post);
  }
  return posts;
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
  const segments = filter.split("/").filter(Boolean);
  const section = segments[segments.length - 1] ?? "";
  // Genre filters are "/racz/genre/{slug}".
  const isGenreFilter = segments[segments.length - 2] === "genre";

  if (isGenreFilter) {
    const ids = GENRE_IDS[section];
    if (!ids) return [];
    // Page 1 = movies, page 2+ = TV (same convention as ArrowTV shelves).
    const isTv = page >= 2;
    const type: MediaType = isTv ? "tv" : "movie";
    const data = await tmdbGet<PagedResponse>(
      providerContext,
      signal,
      `discover/${type}`,
      {
        with_genres: String(ids[isTv ? 1 : 0]),
        sort_by: "popularity.desc",
        page: String(isTv ? page - 1 : page),
      },
    );
    return toPosts(data?.results, type);
  }

  const today = new Date().toISOString().slice(0, 10);
  let path = "";
  let params: Record<string, string> = { page: String(page) };
  let fallback: MediaType = "movie";

  switch (section) {
    case "trending":
      path = "trending/all/day";
      break;
    case "popular-movies":
      path = "discover/movie";
      params.sort_by = "popularity.desc";
      break;
    case "new-movies":
      path = "discover/movie";
      params.sort_by = "primary_release_date.desc";
      params["primary_release_date.lte"] = today;
      // Brand-new unindexed titles have no streams on any Racz city
      // backend (500 "No streams available"); require a vote floor so
      // the row surfaces new-but-notable, indexed releases.
      params["vote_count.gte"] = "150";
      break;
    case "popular-tv":
      path = "discover/tv";
      params.sort_by = "popularity.desc";
      fallback = "tv";
      break;
    case "new-tv":
      path = "discover/tv";
      params.sort_by = "first_air_date.desc";
      params["first_air_date.lte"] = today;
      params["vote_count.gte"] = "150";
      fallback = "tv";
      break;
    case "anime":
      path = "discover/tv";
      params.sort_by = "popularity.desc";
      params.with_genres = "16";
      params.with_original_language = "ja";
      fallback = "tv";
      break;
    case "kdrama":
      path = "discover/tv";
      params.sort_by = "popularity.desc";
      params.with_original_language = "ko";
      fallback = "tv";
      break;
    default:
      return [];
  }

  const data = await tmdbGet<PagedResponse>(
    providerContext,
    signal,
    path,
    params,
  );
  return toPosts(data?.results, fallback);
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
  const data = await tmdbGet<PagedResponse>(
    providerContext,
    signal,
    "search/multi",
    { query: searchQuery, page: String(page) },
  );
  // multi-search also returns people — keep only movie/tv with posters.
  return toPosts(data?.results).filter(
    (post) =>
      /racz\.to\/(movie|tv)\/\d+$/.test(post.link) && post.image !== "",
  );
};
