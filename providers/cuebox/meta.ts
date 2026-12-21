import { Info, ProviderContext } from "../types";
import {
  apiGet,
  episodesMenuLink,
  getSiteBase,
  movieStreamLink,
  parseDetailLink,
  postLink,
  tmdbImage,
} from "./shared";

// Cuebox detail metadata via the site catalog API (verified
// live 2026-12-21): GET /api/catalog/title/{movie|tv}/{id}
// returns a full item (imdbId, genres, cast, creators,
// poster/backdrop paths, voteAverage, runtime, slug).
// Post links carry slugs (/movie/{slug}, /watch/movie/
// {slug}); slug links are resolved to TMDB ids via
// GET /api/catalog/resolve/{type}/{slug} -> {id, type}.

interface CatalogPerson {
  name?: string;
}

interface CatalogTitleItem {
  id?: number;
  type?: string;
  title?: string;
  overview?: string;
  poster?: string | null;
  backdrop?: string | null;
  imdbId?: string;
  genres?: string[];
  voteAverage?: number;
  releaseDate?: string;
  year?: number;
  cast?: CatalogPerson[];
  anime?: boolean;
  slug?: string;
  watchHref?: string;
}

interface TitleResponse {
  item?: CatalogTitleItem;
}

interface ResolveResponse {
  id?: number;
  type?: string;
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
    throw new Error(`Cuebox: unrecognized media link "${link}"`);
  }
  const base = await getSiteBase(providerContext);

  let tmdbId = parsed.id;
  if (!tmdbId && parsed.slug) {
    const resolved = await apiGet<ResolveResponse>(
      providerContext,
      undefined,
      `resolve/${parsed.type}/${parsed.slug}`,
    );
    if (typeof resolved?.id !== "number") {
      throw new Error(`Cuebox: could not resolve slug "${parsed.slug}"`);
    }
    tmdbId = String(resolved.id);
  }
  if (!tmdbId) {
    throw new Error(`Cuebox: unrecognized media link "${link}"`);
  }

  const data = await apiGet<TitleResponse>(
    providerContext,
    undefined,
    `title/${parsed.type}/${tmdbId}`,
  );
  const item = data?.item;
  const title = (item?.title || "").trim();
  if (!item || !title) {
    throw new Error(
      `Cuebox: could not read title for ${parsed.type}/${tmdbId}`,
    );
  }

  const isSeries = parsed.type === "tv";
  const poster = tmdbImage(item.poster, "w500");
  const backdrop = tmdbImage(item.backdrop, "w780");
  const imdbId = typeof item.imdbId === "string" ? item.imdbId : "";

  const rating =
    typeof item.voteAverage === "number" && item.voteAverage > 0
      ? item.voteAverage.toFixed(1)
      : undefined;
  const year =
    (typeof item.year === "number" && item.year > 0
      ? String(item.year)
      : undefined) || item.releaseDate?.match(/\d{4}/)?.[0];

  const tags = Array.isArray(item.genres)
    ? item.genres.filter((n) => typeof n === "string" && n.trim().length > 0)
    : undefined;
  const cast = Array.isArray(item.cast)
    ? item.cast
        .slice(0, 10)
        .map((c) => c?.name)
        .filter((n): n is string => typeof n === "string" && n.trim().length > 0)
    : undefined;

  const linkList = isSeries
    ? [
        {
          title,
          ...(year ? { quality: year } : {}),
          episodesLink: episodesMenuLink(tmdbId),
        },
      ]
    : [
        {
          title,
          ...(year ? { quality: year } : {}),
          directLinks: [
            {
              title: "Watch Now",
              link: movieStreamLink(tmdbId),
              type: "movie" as const,
            },
          ],
        },
      ];

  const webUrl =
    typeof item.watchHref === "string" && item.watchHref
      ? item.watchHref.startsWith("http")
        ? item.watchHref
        : `${base}${item.watchHref.startsWith("/") ? "" : "/"}${item.watchHref}`
      : postLink(
          base,
          parsed.type,
          Number(tmdbId),
          typeof item.slug === "string" && item.slug ? item.slug : undefined,
        );

  return {
    title,
    image: poster || backdrop,
    ...(poster ? { poster } : {}),
    synopsis: (item.overview || "").trim(),
    ...(item.anime ? { isAnime: true } : {}),
    imdbId,
    tmdbId,
    type: isSeries ? "series" : "movie",
    ...(tags && tags.length ? { tags } : {}),
    ...(cast && cast.length ? { cast } : {}),
    ...(rating ? { rating } : {}),
    linkList,
    webUrl,
  };
};
