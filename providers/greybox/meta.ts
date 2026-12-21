import { Info, ProviderContext } from "../types";
import {
  episodesMenuLink,
  getSiteBase,
  movieStreamLink,
  parseDetailLink,
  postLink,
  decodeHtmlEntities,
  tmdbGet,
} from "./shared";

// GreyBox detail metadata (verified live 2026-12-21):
// The SSR detail page /details/{id}?m|?tv carries
// og:title (with a "- Watch Online Free in HD"
// suffix), og:description, og:image, and JSON-LD
// (name, description, image, genre list). IMDb id,
// rating and cast are filled best-effort via
// TMDB-direct. Movies get a direct stream link;
// series get an episodesLink menu.

const USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";

interface JsonLd {
  "@type"?: string;
  name?: string;
  description?: string;
  image?: string;
  genre?: string[] | string;
  datePublished?: string;
}

interface TmdbDetailLite {
  imdb_id?: string;
  vote_average?: number;
  original_language?: string;
  genre_ids?: number[];
  external_ids?: { imdb_id?: string };
  credits?: { cast?: { name?: string }[] };
}

function ogContent(html: string, property: string): string {
  const m = html.match(
    new RegExp(`property="og:${property}" content="([^"]*)"`, "i"),
  );
  return m ? decodeHtmlEntities(m[1]) : "";
}

export const getMeta = async function ({
  link,
  provider,
  providerContext,
}: {
  link: string;
  provider?: string;
  providerContext: ProviderContext;
}): Promise<Info> {
  void provider;
  const parsed = parseDetailLink(link);
  if (!parsed) {
    throw new Error(`GreyBox: unrecognized media link "${link}"`);
  }
  const resolvedId = parsed.id;
  const base = await getSiteBase(providerContext);
  const isSeries = parsed.type === "tv";

  const detailUrl = `${base}/${parsed.type}/${resolvedId}`;
  const res = await fetch(detailUrl, {
    headers: { "User-Agent": USER_AGENT, Referer: `${base}/` },
  });
  if (!res.ok) {
    throw new Error(`GreyBox: HTTP ${res.status} for ${detailUrl}`);
  }
  const html = await res.text();

  let ld: JsonLd | null = null;
  const ldMatches = html.matchAll(
    /<script type="application\/ld\+json">([\s\S]*?)<\/script>/gi,
  );
  for (const m of ldMatches) {
    try {
      const parsedLd = JSON.parse(m[1]) as JsonLd;
      if (parsedLd && (parsedLd["@type"] === "Movie" || parsedLd["@type"] === "TVSeries")) {
        ld = parsedLd;
        break;
      }
      if (!ld && parsedLd?.name) ld = parsedLd;
    } catch {
      // keep looking
    }
  }

  const ogTitle = ogContent(html, "title").replace(
    /\s*-\s*Watch Online Free in HD\s*$/i,
    "",
  );
  const title = decodeHtmlEntities(ld?.name || ogTitle || "").trim();
  if (!title) {
    throw new Error(
      `GreyBox: could not read title for ${parsed.type}/${parsed.id}`,
    );
  }

  const image = ld?.image || ogContent(html, "image");
  const synopsis = decodeHtmlEntities(
    ld?.description || ogContent(html, "description") || "",
  ).trim();

  const ldGenres = Array.isArray(ld?.genre)
    ? ld.genre
    : typeof ld?.genre === "string"
      ? [ld.genre]
      : [];
  const tags = ldGenres
    .map((g) => decodeHtmlEntities(String(g)).trim())
    .filter(Boolean);

  // Best-effort enrichment via TMDB-direct.
  let imdbId = "";
  let rating: string | undefined;
  let cast: string[] | undefined;
  let isAnime = false;
  try {
    const tmdbDetail = await tmdbGet<TmdbDetailLite>(
      providerContext,
      undefined,
      `${parsed.type}/${resolvedId}`,
      { append_to_response: isSeries ? "external_ids,credits" : "credits" },
    );
    imdbId =
      (typeof tmdbDetail?.imdb_id === "string" && tmdbDetail.imdb_id) ||
      tmdbDetail?.external_ids?.imdb_id ||
      "";
    if (typeof tmdbDetail?.vote_average === "number" && tmdbDetail.vote_average > 0) {
      rating = tmdbDetail.vote_average.toFixed(1);
    }
    if (Array.isArray(tmdbDetail?.credits?.cast)) {
      cast = tmdbDetail.credits.cast
        .slice(0, 10)
        .map((c) => c?.name)
        .filter((n): n is string => typeof n === "string" && n.trim().length > 0);
    }
    isAnime =
      tmdbDetail?.original_language === "ja" &&
      Array.isArray(tmdbDetail?.genre_ids) &&
      tmdbDetail.genre_ids.includes(16);
  } catch {
    // enrichment is best-effort
  }

  const year =
    ogContent(html, "title").match(/\((\d{4})\)/)?.[1] ||
    (typeof ld?.datePublished === "string"
      ? ld.datePublished.match(/\d{4}/)?.[0]
      : undefined);

  const linkList = isSeries
    ? [
        {
          title,
          ...(year ? { quality: year } : {}),
          episodesLink: episodesMenuLink(resolvedId),
        },
      ]
    : [
        {
          title,
          ...(year ? { quality: year } : {}),
          directLinks: [
            {
              title: "Watch Now",
              link: movieStreamLink(resolvedId),
              type: "movie" as const,
            },
          ],
        },
      ];

  return {
    title,
    image,
    ...(image ? { poster: image } : {}),
    synopsis,
    ...(isAnime ? { isAnime: true } : {}),
    imdbId,
    tmdbId: resolvedId,
    type: isSeries ? "series" : "movie",
    ...(tags && tags.length ? { tags } : {}),
    ...(cast && cast.length ? { cast } : {}),
    ...(rating ? { rating } : {}),
    linkList,
    webUrl: postLink(base, parsed.type, Number(resolvedId)),
  };
};
