import { Info, ProviderContext } from "../types";
import {
  episodesMenuLink,
  getSiteBase,
  movieStreamLink,
  parseDetailLink,
  postLink,
  apiGet,
} from "./shared";

// Zoryva detail metadata (verified live 2026-12-21):
// GET detail?type={type}&id={id} returns a rich
// normalized object — full poster/backdrop URLs,
// genres as string names, cast[{name}], numeric
// voteAverage, imdbId, seasons[] (with embedded
// episodes) for TV. Movies get a direct stream
// link; series get an episodesLink menu.

interface ZoryvaDetail {
  title?: string;
  overview?: string;
  posterPath?: string;
  backdropPath?: string;
  logoPath?: string;
  imdbId?: string;
  genres?: string[];
  voteAverage?: number;
  releaseDate?: string;
  releaseYear?: number;
  language?: string;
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
    throw new Error(`Zoryva: unrecognized media link "${link}"`);
  }
  const resolvedId = parsed.id;
  const base = await getSiteBase(providerContext);

  const detail = await apiGet<ZoryvaDetail>(
    providerContext,
    undefined,
    "detail",
    { type: parsed.type, id: String(resolvedId) },
  );
  const title = (detail?.title || "").trim();
  if (!detail || !title) {
    throw new Error(
      `Zoryva: could not read title for ${parsed.type}/${parsed.id}`,
    );
  }

  const isSeries = parsed.type === "tv";
  const poster = detail.posterPath || "";
  const backdrop = detail.backdropPath || detail.logoPath || "";

  const imdbId =
    (typeof detail.imdbId === "string" && detail.imdbId) || "";

  const rating =
    typeof detail.voteAverage === "number" && detail.voteAverage > 0
      ? detail.voteAverage.toFixed(1)
      : undefined;
  const year =
    (detail.releaseDate || "").match(/\d{4}/)?.[0] ||
    (typeof detail.releaseYear === "number"
      ? String(detail.releaseYear)
      : undefined);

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
    detail.language === "ja" &&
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
