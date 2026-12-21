import { Info, ProviderContext } from "../types";

// AniRaku provider — meta.ts
// Detail metadata from AniList GraphQL (mirror first, official fallback
// — see posts.ts for the shared helper). Series return an
// `episodesLink` (aniraku:{id}:{malId}) so episodes.ts can fetch the
// full (possibly 1000+) episode list from the AniRaku backend instead
// of embedding it here. Movies link straight to episode 1.

const MIRROR_GRAPHQL = "https://graphql.aniraku.tech";
const OFFICIAL_GRAPHQL = "https://graphql.anilist.co";
const SITE_URL = "https://www.aniraku.tech";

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
): Promise<any> {
  const override = await getSetting<string>(
    providerContext,
    "graphqlEndpoint",
    "",
  );
  const primary = override.replace(/\/+$/, "") || MIRROR_GRAPHQL;
  const endpoints =
    primary === OFFICIAL_GRAPHQL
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

const DETAIL_QUERY = `
query ($id: Int) {
  Media(id: $id, type: ANIME) {
    id
    idMal
    title { romaji english native userPreferred }
    coverImage { extraLarge large medium }
    bannerImage
    description
    format
    status
    episodes
    duration
    averageScore
    genres
    season
    seasonYear
    startDate { year month day }
    endDate { year month day }
    externalLinks { site url }
    studios { nodes { name } }
    isAdult
  }
}`;

function extractId(link: string): number {
  const raw = (link || "").trim();
  if (!raw) return 0;
  // aniraku:{id}[:{malId}] internal links
  const internal = raw.match(/^aniraku:(\d+)/);
  if (internal) return parseInt(internal[1], 10);
  // https://www.aniraku.tech/info/{id}/{slug} or /watch/{id}/...
  const pathMatch = raw.match(/\/(?:info|watch)\/(\d+)/);
  if (pathMatch) return parseInt(pathMatch[1], 10);
  // Bare numeric id
  if (/^\d+$/.test(raw)) return parseInt(raw, 10);
  return 0;
}

function stripHtml(text: string): string {
  return text
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/<\/p>/gi, " ")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#0?39;|&apos;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/\s+/g, " ")
    .trim();
}

function animeSlug(title: string): string {
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return slug || "anime";
}

function extractImdbId(media: any): string {
  const links: any[] = media?.externalLinks || [];
  for (const entry of links) {
    const url = String(entry?.url || "");
    const match = url.match(/tt\d{7,10}/);
    if (match) return match[0];
  }
  return "";
}

export const getMeta = async function ({
  link,
  providerContext,
}: {
  link: string;
  providerContext: ProviderContext;
}): Promise<Info> {
  const id = extractId(link);
  if (!id) {
    throw new Error(
      `AniRaku: could not determine AniList id from link: ${link}`,
    );
  }

  const lang = await getSetting<string>(providerContext, "preferredLang", "sub");
  const data = await anilistQuery(providerContext, DETAIL_QUERY, { id });
  const media = data?.Media;
  if (!media) {
    throw new Error(`AniRaku: anime not found for AniList id: ${id}`);
  }

  const titles = media.title || {};
  const title =
    (titles.english || "").trim() ||
    (titles.romaji || "").trim() ||
    (titles.native || "").trim() ||
    `Anime ${id}`;
  const year =
    media.seasonYear ||
    media.startDate?.year ||
    (String(media.startDate?.year || "").match(/\d{4}/) || [""])[0];

  let synopsis = stripHtml(String(media.description || ""));
  if (!synopsis) {
    synopsis = `${title}${year ? ` (${year})` : ""} — streaming via AniRaku.`;
  }

  const tags: string[] = Array.isArray(media.genres)
    ? media.genres.map((g: any) => String(g)).filter(Boolean)
    : [];
  if (year && !tags.includes(String(year))) tags.unshift(String(year));

  const image =
    media.coverImage?.extraLarge ||
    media.coverImage?.large ||
    media.coverImage?.medium ||
    media.bannerImage ||
    "";

  const malId = Number(media.idMal) || 0;
  const isMovie = String(media.format || "").toUpperCase() === "MOVIE";
  const streamLang = lang === "dub" ? "dub" : "sub";

  return {
    title,
    synopsis,
    image,
    imdbId: extractImdbId(media),
    type: isMovie ? "movie" : "series",
    isAnime: true,
    ...(typeof media.averageScore === "number" && media.averageScore > 0
      ? { rating: (media.averageScore / 10).toFixed(1) }
      : {}),
    tags,
    linkList: isMovie
      ? [
          {
            title: "Movie",
            directLinks: [
              {
                title,
                link: `aniraku:${id}:1:${streamLang}:${malId}`,
                type: "movie",
              },
            ],
          },
        ]
      : [
          {
            title: "Episodes",
            episodesLink: `aniraku:${id}:${malId}`,
          },
        ],
    webUrl: `${SITE_URL}/info/${id}/${animeSlug(title)}`,
  };
};
