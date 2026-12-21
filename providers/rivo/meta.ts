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

// Rivo detail metadata (verified live 2026-12-21):
// GET details/{type}/{id} returns a rich object —
// TMDB poster/backdrop paths, genres[{id,name}],
// cast[{name,role}], numeric rating, imdbId,
// originalLanguage, seasons[] for TV. Movies get
// a direct stream link; series get an
// episodesLink menu.

interface RivoGenre {
  id?: number;
  name?: string;
}

interface RivoDetail {
  title?: string;
  overview?: string;
  poster?: string;
  backdrop?: string;
  logo?: string;
  imdbId?: string;
  genres?: RivoGenre[];
  genreIds?: number[];
  rating?: number;
  date?: string;
  originalLanguage?: string;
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
    throw new Error(`Rivo: unrecognized media link "${link}"`);
  }
  const resolvedId = parsed.id;
  const base = await getSiteBase(providerContext);

  const detail = await apiGet<RivoDetail>(
    providerContext,
    undefined,
    `details/${parsed.type}/${resolvedId}`,
  );
  const title = (detail?.title || "").trim();
  if (!detail || !title) {
    throw new Error(
      `Rivo: could not read title for ${parsed.type}/${parsed.id}`,
    );
  }

  const isSeries = parsed.type === "tv";
  const poster = tmdbImage(detail.poster, "w500");
  const backdrop =
    tmdbImage(detail.backdrop, "w780") || tmdbImage(detail.logo, "w780");

  const imdbId =
    (typeof detail.imdbId === "string" && detail.imdbId) || "";

  const rating =
    typeof detail.rating === "number" && detail.rating > 0
      ? detail.rating.toFixed(1)
      : undefined;
  const year = (detail.date || "").match(/\d{4}/)?.[0];

  const tags = Array.isArray(detail.genres)
    ? detail.genres
        .map((g) => g?.name)
        .filter((n): n is string => typeof n === "string" && n.trim().length > 0)
    : undefined;

  const cast = Array.isArray(detail.cast)
    ? detail.cast
        .slice(0, 10)
        .map((c) => c?.name)
        .filter((n): n is string => typeof n === "string" && n.trim().length > 0)
    : undefined;

  const isAnime =
    detail.originalLanguage === "ja" &&
    ((Array.isArray(detail.genreIds) && detail.genreIds.includes(16)) ||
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
