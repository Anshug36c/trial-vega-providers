import { Post, ProviderContext } from "../types";

// Cinezo home rows + genre shelves + search, powered by the site's own
// JSON API (discovered in its Next.js client bundles and verified live):
//   GET /api/trending                                  -> [{...}, ...] (10 items, no paging)
//   GET /api/discover?type=movie|tv&page=n&genre=&year=&country=&provider=&lang=&base=
//                                                      -> {results, total_pages} (20/page)
//   GET /api/categories?genre=<tmdbId>&type=movie|tv&page=n
//                                                      -> {results, total_pages, total_results}
//   GET /api/search?q=<query>&type=all|movie|tv|person -> [{...}, ...]
//
// Items on the site carry TMDB IDs; detail links use the site's own
// /movie/{id} and /tv/{id} routes, which meta.ts parses back.

const TMDB_IMG = "https://image.tmdb.org/t/p/w342";
// cinezo.st sits behind Cloudflare rules that 403 the plain
// commonHeaders UA+Accept set from axios, while an EMPTY User-Agent
// (or full browser fetch headers) passes — verified live 2026-12-21
// on every endpoint (discover/trending/categories/search/tv-episodes/
// detail pages). Site requests therefore send an empty UA, like the
// Yenime/FlikHub backends in stream.ts. PunkFlix playback keeps the
// browser UA (see stream.ts).
function siteHeaders(referer: string): Record<string, string> {
  return { "User-Agent": "", Referer: referer, Accept: "application/json" };
}


type MediaType = "movie" | "tv";

interface ApiItem {
  id?: number;
  media_type?: string;
  title?: string;
  name?: string;
  poster_path?: string | null;
  release_date?: string;
  first_air_date?: string;
  genre_ids?: number[];
}

interface DiscoverResponse {
  results?: ApiItem[];
  total_pages?: number;
}

interface CategoriesResponse {
  results?: ApiItem[];
  total_pages?: number;
  total_results?: number;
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

async function getApiBase(providerContext: ProviderContext): Promise<string> {
  let base = "https://cinezo.st";
  try {
    const override = await providerContext.kvStore?.get<string>("apiBaseUrl");
    if (typeof override === "string" && override.trim()) {
      base = override.trim().replace(/\/+$/, "");
    }
  } catch {
    // kvStore absent in CLI tests — use the default host.
  }
  return base;
}

function toPost(item: ApiItem, fallbackType?: MediaType): Post | null {
  if (!item || typeof item.id !== "number" || !Number.isFinite(item.id)) {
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
    link: `https://cinezo.st/${kind}/${item.id}`,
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

async function fetchDiscover(
  providerContext: ProviderContext,
  signal: AbortSignal | undefined,
  params: Record<string, string>,
): Promise<ApiItem[]> {
  const base = await getApiBase(providerContext);
  const query = new URLSearchParams(params).toString();
  const { data } = await providerContext.axios.get<DiscoverResponse>(
    `${base}/api/discover?${query}`,
    {
      headers: siteHeaders(`${base}/`),
      signal,
      timeout: 30000,
    },
  );
  return Array.isArray(data?.results) ? data.results : [];
}

async function fetchCategories(
  providerContext: ProviderContext,
  signal: AbortSignal | undefined,
  genreId: number,
  type: MediaType,
  page: number,
): Promise<ApiItem[]> {
  const base = await getApiBase(providerContext);
  const query = new URLSearchParams({
    genre: String(genreId),
    type,
    page: String(page),
  }).toString();
  const { data } = await providerContext.axios.get<CategoriesResponse>(
    `${base}/api/categories?${query}`,
    {
      headers: siteHeaders(`${base}/`),
      signal,
      timeout: 30000,
    },
  );
  return Array.isArray(data?.results) ? data.results : [];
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
  // Genre filters are "/cinezo/genre/{slug}" — "genre" is its own
  // segment, so the slug is the LAST segment and the marker is the
  // second-to-last.
  const isGenreFilter = segments[segments.length - 2] === "genre";

  if (section === "trending") {
    // /api/trending returns a fixed top-10 — no paging. Page 1 only.
    if (page > 1) return [];
    const base = await getApiBase(providerContext);
    const { data } = await providerContext.axios.get<ApiItem[]>(
      `${base}/api/trending`,
      {
        headers: siteHeaders(`${base}/`),
        signal,
        timeout: 30000,
      },
    );
    return toPosts(data);
  }

  if (isGenreFilter) {
    const slug = section;
    const ids = GENRE_IDS[slug];
    if (!ids) return [];
    // Genre shelves show movies first (the site's Categories sheet opens
    // on movies); page 1 = movies, page 2 = TV, then keep paging TV.
    const isTv = page >= 2;
    const type: MediaType = isTv ? "tv" : "movie";
    const items = await fetchCategories(
      providerContext,
      signal,
      ids[isTv ? 1 : 0],
      type,
      isTv ? page - 1 : page,
    );
    return toPosts(items, type);
  }

  let params: Record<string, string> | null = null;
  switch (section) {
    case "popular-movies":
      params = { type: "movie", page: String(page) };
      break;
    case "popular-tv":
      params = { type: "tv", page: String(page) };
      break;
    case "new-movies":
      params = { type: "movie", page: String(page), year: String(new Date().getFullYear()) };
      break;
    case "new-tv":
      params = { type: "tv", page: String(page), year: String(new Date().getFullYear()) };
      break;
    case "anime":
      params = { type: "tv", page: String(page), lang: "ja" };
      break;
    case "kdrama":
      params = { type: "tv", page: String(page), lang: "ko" };
      break;
    default:
      return [];
  }
  const items = await fetchDiscover(providerContext, signal, params);
  return toPosts(items, section.includes("tv") || section === "anime" || section === "kdrama" ? "tv" : "movie");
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
  // /api/search returns a single un-paged result list.
  if (page > 1) return [];
  const base = await getApiBase(providerContext);
  const query = new URLSearchParams({
    q: searchQuery,
    type: "all",
  }).toString();
  const { data } = await providerContext.axios.get<ApiItem[]>(
    `${base}/api/search?${query}`,
    {
      headers: siteHeaders(`${base}/search`),
      signal,
      timeout: 30000,
    },
  );
  // People results have no media_type and no title/name film fields we can
  // link to — toPosts drops anything without a usable movie/tv shape.
  return toPosts(Array.isArray(data) ? data : []).filter(
    (post) => /cinezo\.st\/(movie|tv)\/\d+$/.test(post.link),
  );
};
