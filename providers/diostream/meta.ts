import { Info, ProviderContext } from "../types";
import {
  episodesMenuLink,
  getSiteBase,
  movieStreamLink,
  parseDetailLink,
  postLink,
  apiGet,
} from "./shared";

// DioStream detail metadata (verified live 2026-12-21):
// GET metadata/{type}/{id} (encrypted API) returns a
// rich object: ids{tmdb,imdb}, absolute poster/
// backdrop urls, genre names, cast[{name,character}],
// rating{average,count}, seasons[] for TV. Movies
// get a direct stream link; series get an
// episodesLink menu.

interface SvDetail {
  title?: string;
  overview?: string;
  poster?: string;
  backdrop?: string;
  logo?: string;
  ids?: { imdb?: string };
  genres?: string[];
  rating?: { average?: number };
  year?: string | number;
  release_date?: string;
  first_air_date?: string;
  original_language?: string;
  cast?: { name?: string }[];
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
    throw new Error(`DioStream: unrecognized media link "${link}"`);
  }
  const resolvedId = parsed.id;
  const base = await getSiteBase(providerContext);

  const detail = await apiGet<SvDetail>(
    providerContext,
    undefined,
    `metadata/${parsed.type}/${resolvedId}`,
  );
  const title = (detail?.title || "").trim();
  if (!detail || !title) {
    throw new Error(
      `DioStream: could not read title for ${parsed.type}/${parsed.id}`,
    );
  }

  const isSeries = parsed.type === "tv";
  const poster = detail.poster || "";
  const backdrop = detail.backdrop || detail.logo || "";

  const imdbId =
    (typeof detail.ids?.imdb === "string" && detail.ids.imdb) || "";

  const avg =
    typeof detail.rating?.average === "number" && detail.rating.average > 0
      ? detail.rating.average
      : undefined;
  const rating = avg !== undefined ? avg.toFixed(1) : undefined;
  const year =
    (detail.year ? String(detail.year) : undefined) ||
    (detail.release_date || detail.first_air_date || "").match(/\d{4}/)?.[0];

  const tags = Array.isArray(detail.genres)
    ? detail.genres.filter(
        (n): n is string => typeof n === "string" && n.trim().length > 0,
      )
    : undefined;

  const cast = Array.isArray(detail.cast)
    ? detail.cast
        .slice(0, 10)
        .map((c) => c?.name)
        .filter((n): n is string => typeof n === "string" && n.trim().length > 0)
    : undefined;

  const isAnime =
    detail.original_language === "ja" &&
    Array.isArray(tags) &&
    tags.includes("Animation");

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
    image: poster || backdrop,
    ...(poster ? { poster } : {}),
    synopsis: (detail.overview || "").trim(),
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
