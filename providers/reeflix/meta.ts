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

// Reeflix detail metadata comes from the site's own
// content API (verified live 2026-12-21):
// GET /content/content/{movies|tv}/{tmdbId} returns a
// rich detail (poster/overview/cast with person names,
// genreIds, imdbId, externalIds). Movies get a direct
// stream link; series get an episodesLink menu.

interface ReeflixPerson {
  name?: string;
}

interface ReeflixCastEntry {
  character?: string;
  person?: ReeflixPerson;
  name?: string;
}

interface ReeflixDetail {
  title?: string;
  name?: string;
  overview?: string;
  posterPath?: string | null;
  backdropPath?: string | null;
  imdbId?: string;
  externalIds?: { imdb_id?: string };
  genreIds?: number[];
  voteAverage?: number;
  releaseDate?: string;
  firstAirDate?: string;
  originalLanguage?: string;
  cast?: ReeflixCastEntry[];
}

// TMDB genre id -> name (movie + TV combined; the API
// only returns genreIds, no names).
const GENRE_NAMES: Record<number, string> = {
  28: "Action",
  12: "Adventure",
  16: "Animation",
  35: "Comedy",
  80: "Crime",
  99: "Documentary",
  18: "Drama",
  10751: "Family",
  14: "Fantasy",
  36: "History",
  27: "Horror",
  10402: "Music",
  9648: "Mystery",
  10749: "Romance",
  878: "Science Fiction",
  10770: "TV Movie",
  53: "Thriller",
  10752: "War",
  37: "Western",
  10759: "Action & Adventure",
  10762: "Kids",
  10763: "News",
  10764: "Reality",
  10765: "Sci-Fi & Fantasy",
  10766: "Soap",
  10767: "Talk",
  10768: "War & Politics",
};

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
    throw new Error(`Reeflix: unrecognized media link "${link}"`);
  }
  const resolvedId = parsed.id;
  const base = await getSiteBase(providerContext);
  const path = parsed.type === "movie" ? "movies" : "tv";

  const detail = await apiGet<ReeflixDetail>(
    providerContext,
    undefined,
    `${path}/${resolvedId}`,
  );
  const title = (detail?.title || detail?.name || "").trim();
  if (!detail || !title) {
    throw new Error(
      `Reeflix: could not read title for ${parsed.type}/${parsed.id}`,
    );
  }

  const isSeries = parsed.type === "tv";
  const poster = tmdbImage(detail.posterPath, "w500");
  const backdrop = tmdbImage(detail.backdropPath, "w780");

  const imdbId =
    (typeof detail.imdbId === "string" && detail.imdbId) ||
    detail.externalIds?.imdb_id ||
    "";

  const rating =
    typeof detail.voteAverage === "number" && detail.voteAverage > 0
      ? detail.voteAverage.toFixed(1)
      : undefined;
  const dateStr = detail.releaseDate || detail.firstAirDate || "";
  const year = dateStr.match(/\d{4}/)?.[0];

  const tags = Array.isArray(detail.genreIds)
    ? detail.genreIds
        .map((id) => GENRE_NAMES[id])
        .filter((n): n is string => typeof n === "string" && n.length > 0)
    : undefined;

  const cast = Array.isArray(detail.cast)
    ? detail.cast
        .slice(0, 10)
        .map((c) => c?.person?.name || c?.name)
        .filter((n): n is string => typeof n === "string" && n.trim().length > 0)
    : undefined;

  const isAnime =
    detail.originalLanguage === "ja" &&
    Array.isArray(detail.genreIds) &&
    detail.genreIds.includes(16);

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
