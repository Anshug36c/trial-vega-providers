import { Info, ProviderContext } from "../types";
import {
  episodesMenuLink,
  getSiteBase,
  movieStreamLink,
  parseDetailLink,
  postLink,
  apiGet,
  tmdbImage,
} from "./shared";

// CinemaOS detail metadata (verified live 2026-12-21):
// GET tmdb?requestID=movieData|tvData&id= returns
// the full TMDB detail (imdb_id for movies,
// external_ids for TV, genres[{id,name}],
// credits{cast}, seasons[] for TV). Movies get a
// direct stream link; series get an episodesLink
// menu.

interface CinemaGenre {
  id?: number;
  name?: string;
}

interface CinemaDetail {
  title?: string;
  name?: string;
  overview?: string;
  poster_path?: string | null;
  backdrop_path?: string | null;
  imdb_id?: string;
  external_ids?: { imdb_id?: string };
  genres?: CinemaGenre[];
  vote_average?: number;
  release_date?: string;
  first_air_date?: string;
  original_language?: string;
  genre_ids?: number[];
  credits?: { cast?: { name?: string }[] };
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
    throw new Error(`CinemaOS: unrecognized media link "${link}"`);
  }
  const resolvedId = parsed.id;
  const base = await getSiteBase(providerContext);

  const detail = await apiGet<CinemaDetail>(
    providerContext,
    undefined,
    "tmdb",
    {
      requestID: parsed.type === "tv" ? "tvData" : "movieData",
      id: resolvedId,
    },
  );
  const title = (detail?.title || detail?.name || "").trim();
  if (!detail || !title) {
    throw new Error(
      `CinemaOS: could not read title for ${parsed.type}/${parsed.id}`,
    );
  }

  const isSeries = parsed.type === "tv";
  const poster = tmdbImage(detail.poster_path, "w500");
  const backdrop = tmdbImage(detail.backdrop_path, "w780");

  const imdbId =
    (typeof detail.imdb_id === "string" && detail.imdb_id) ||
    detail.external_ids?.imdb_id ||
    "";

  const rating =
    typeof detail.vote_average === "number" && detail.vote_average > 0
      ? detail.vote_average.toFixed(1)
      : undefined;
  const dateStr = detail.release_date || detail.first_air_date || "";
  const year = dateStr.match(/\d{4}/)?.[0];

  const tags = Array.isArray(detail.genres)
    ? detail.genres
        .map((g) => g?.name)
        .filter((n): n is string => typeof n === "string" && n.trim().length > 0)
    : undefined;

  const cast = Array.isArray(detail.credits?.cast)
    ? detail.credits.cast
        .slice(0, 10)
        .map((c) => c?.name)
        .filter((n): n is string => typeof n === "string" && n.trim().length > 0)
    : undefined;

  const isAnime =
    detail.original_language === "ja" &&
    ((Array.isArray(detail.genre_ids) && detail.genre_ids.includes(16)) ||
      (Array.isArray(tags) && tags.includes("Animation")));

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
