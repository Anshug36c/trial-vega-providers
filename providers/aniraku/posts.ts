import { Post, ProviderContext } from "../types";

// AniRaku provider — posts.ts
// Metadata comes from AniList GraphQL — the same source aniraku.tech
// uses. Requests go to the AniRaku mirror (graphql.aniraku.tech, which
// works without any Origin header) with the official AniList API as a
// transport fallback, mirroring the site's own client behaviour.
// Post links are canonical aniraku.tech /info/{id}/{slug} pages;
// meta.ts extracts the AniList id back out of that URL.

const MIRROR_GRAPHQL = "https://graphql.aniraku.tech";
const OFFICIAL_GRAPHQL = "https://graphql.anilist.co";
const SITE_URL = "https://www.aniraku.tech";
const PER_PAGE = 30;

async function getSetting<T>(
  providerContext: ProviderContext,
  key: string,
  fallback: T,
): Promise<T> {
  try {
    const value = await providerContext.kvStore?.get<T>(key);
    return value === undefined || value === null || value === ""
      ? fallback
      : value;
  } catch (_e) {
    return fallback;
  }
}

async function anilistQuery(
  providerContext: ProviderContext,
  query: string,
  variables: Record<string, any>,
  preferOfficial = false,
): Promise<any> {
  const override = await getSetting<string>(
    providerContext,
    "graphqlEndpoint",
    "",
  );
  const primary = override.replace(/\/+$/, "") || MIRROR_GRAPHQL;
  const endpoints =
    preferOfficial || primary === OFFICIAL_GRAPHQL
      ? [OFFICIAL_GRAPHQL]
      : [primary, OFFICIAL_GRAPHQL];

  let lastError: any;
  for (const endpoint of endpoints) {
    try {
      const res = await providerContext.axios.post(
        endpoint,
        { query, variables },
        {
          headers: {
            ...(providerContext.commonHeaders || {}),
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          timeout: 20000,
        },
      );
      const raw = res?.data;
      const data = typeof raw === "string" ? JSON.parse(raw) : raw;
      if (data?.errors?.length) {
        // Try the next endpoint (e.g. a mirror limitation), then fail
        // with the first endpoint's message if none work.
        lastError = new Error(
          `AniList GraphQL error: ${data.errors[0]?.message || "unknown"}`,
        );
        continue;
      }
      return data?.data;
    } catch (err) {
      lastError = err;
    }
  }
  throw lastError;
}

// Site-style page query: every declared variable is also used in the
// media() arguments, and callers pass only the variables they set
// (the rest default to null on AniList).
const PAGE_QUERY = `
query ($page: Int, $perPage: Int, $search: String, $genre_in: [String], $format: MediaFormat, $status: MediaStatus, $isAdult: Boolean, $sort: [MediaSort]) {
  Page(page: $page, perPage: $perPage) {
    pageInfo { hasNextPage total currentPage }
    media(type: ANIME, search: $search, genre_in: $genre_in, format: $format, status: $status, isAdult: $isAdult, sort: $sort) {
      id
      title { romaji english native userPreferred }
      coverImage { extraLarge large medium }
      bannerImage
      format
      episodes
      averageScore
      genres
      seasonYear
      isAdult
    }
  }
}`;

const RECENT_QUERY = `
query ($page: Int, $perPage: Int, $greater: Int, $lesser: Int) {
  Page(page: $page, perPage: $perPage) {
    pageInfo { hasNextPage }
    airingSchedules(airingAt_greater: $greater, airingAt_lesser: $lesser, sort: TIME_DESC) {
      airingAt
      episode
      media {
        id
        title { romaji english native userPreferred }
        coverImage { extraLarge large medium }
        bannerImage
        format
        episodes
        averageScore
        genres
        seasonYear
        isAdult
      }
    }
  }
}`;

interface AniListMedia {
  id?: number;
  title?: {
    english?: string | null;
    romaji?: string | null;
    native?: string | null;
    userPreferred?: string | null;
  };
  coverImage?: { extraLarge?: string; large?: string; medium?: string };
  bannerImage?: string | null;
}

function mediaTitle(media: AniListMedia): string {
  const t = media.title || {};
  return (
    (t.english || "").trim() ||
    (t.romaji || "").trim() ||
    (t.native || "").trim() ||
    `Anime ${media.id}`
  );
}

function animeSlug(title: string): string {
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return slug || "anime";
}

function toPost(media: AniListMedia): Post | null {
  if (!media?.id) return null;
  const image =
    media.coverImage?.large ||
    media.coverImage?.extraLarge ||
    media.coverImage?.medium ||
    media.bannerImage ||
    "";
  if (!image) return null;
  const title = mediaTitle(media);
  return {
    title,
    link: `${SITE_URL}/info/${media.id}/${animeSlug(title)}`,
    image,
  };
}

// Catalog/genre filters (see catalog.ts) -> AniList Page variables.
const FILTERS: Record<string, Record<string, any>> = {
  "/aniraku/trending": { sort: ["TRENDING_DESC"] },
  "/aniraku/popular": { sort: ["POPULARITY_DESC"] },
  "/aniraku/top-rated": { sort: ["SCORE_DESC"] },
  "/aniraku/top-airing": {
    status: "RELEASING",
    sort: ["POPULARITY_DESC"],
  },
  "/aniraku/movies": { format: "MOVIE", sort: ["POPULARITY_DESC"] },
  "/aniraku/genre/action": { genre_in: ["Action"] },
  "/aniraku/genre/adventure": { genre_in: ["Adventure"] },
  "/aniraku/genre/comedy": { genre_in: ["Comedy"] },
  "/aniraku/genre/drama": { genre_in: ["Drama"] },
  "/aniraku/genre/fantasy": { genre_in: ["Fantasy"] },
  "/aniraku/genre/horror": { genre_in: ["Horror"] },
  "/aniraku/genre/mecha": { genre_in: ["Mecha"] },
  "/aniraku/genre/mystery": { genre_in: ["Mystery"] },
  "/aniraku/genre/romance": { genre_in: ["Romance"] },
  "/aniraku/genre/sci-fi": { genre_in: ["Sci-Fi"] },
  "/aniraku/genre/slice-of-life": { genre_in: ["Slice of Life"] },
  "/aniraku/genre/supernatural": { genre_in: ["Supernatural"] },
};

for (const key of Object.keys(FILTERS)) {
  if (!FILTERS[key].sort) FILTERS[key].sort = ["POPULARITY_DESC"];
}

async function fetchPage(
  providerContext: ProviderContext,
  variables: Record<string, any>,
  preferOfficial = false,
): Promise<Post[]> {
  const data = await anilistQuery(
    providerContext,
    PAGE_QUERY,
    { isAdult: false, ...variables },
    preferOfficial,
  );
  const media: AniListMedia[] = data?.Page?.media || [];
  const posts: Post[] = [];
  for (const item of media) {
    const post = toPost(item);
    if (post) posts.push(post);
  }
  return posts;
}

export const getPosts = async function ({
  filter,
  page,
  providerContext,
}: {
  filter: string;
  page: number;
  providerValue: string;
  signal: AbortSignal;
  providerContext: ProviderContext;
}): Promise<Post[]> {
  const currentPage = Math.max(1, page || 1);

  // "Recently aired" mirrors the site's Newest rail: freshest airing
  // schedules in a 30-day window, de-duplicated by show within the page.
  if (filter === "/aniraku/recent") {
    const now = Math.floor(Date.now() / 1000);
    const data = await anilistQuery(providerContext, RECENT_QUERY, {
      page: currentPage,
      perPage: 50,
      greater: now - 30 * 24 * 60 * 60,
      lesser: now,
    });
    const schedules: any[] = data?.Page?.airingSchedules || [];
    const seen = new Set<number>();
    const posts: Post[] = [];
    for (const schedule of schedules) {
      const media: AniListMedia = schedule?.media || {};
      if (!media.id || seen.has(media.id) || (media as any).isAdult) continue;
      seen.add(media.id);
      const post = toPost(media);
      if (post) posts.push(post);
    }
    return posts;
  }

  const variables = FILTERS[filter] || FILTERS["/aniraku/trending"];
  return fetchPage(providerContext, {
    ...variables,
    page: currentPage,
    perPage: PER_PAGE,
  });
};

export const getSearchPosts = async function ({
  searchQuery,
  page,
  providerContext,
}: {
  searchQuery: string;
  page: number;
  providerValue: string;
  signal: AbortSignal;
  providerContext: ProviderContext;
}): Promise<Post[]> {
  const terms = (searchQuery || "").trim();
  if (!terms) return [];
  const variables = {
    search: terms,
    sort: ["POPULARITY_DESC"],
    page: Math.max(1, page || 1),
    perPage: PER_PAGE,
  };

  let posts = await fetchPage(providerContext, variables);
  if (posts.length === 0) {
    // The mirror's text search can miss titles the official API finds
    // (the site applies the same empty-result fallback).
    posts = await fetchPage(providerContext, variables, true);
  }
  return posts;
};
