import { Info, ProviderContext } from "../types";
import {
  episodesMenuLink,
  getSiteBase,
  movieStreamLink,
  parseDetailLink,
  postLink,
  apiGet,
} from "./shared";

// Reelby detail metadata via the site content API
// (verified live 2026-12-21): GET titles/{type}/{id}
// returns a rich object — absolute poster/backdrop
// urls, genre names, cast with photos, imdbId,
// score, isAnime. Movies get a direct stream link;
// series get an episodesLink menu.

interface ReelbyDetail {
  title?: string;
  overview?: string;
  poster?: string;
  backdrop?: string;
  logo?: string;
  imdbId?: string;
  genres?: string[];
  score?: number;
  year?: number;
  releaseDate?: string;
  isAnime?: boolean;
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
    throw new Error(`Reelby: unrecognized media link "${link}"`);
  }
  const resolvedId = parsed.id;
  const base = await getSiteBase(providerContext);

  const detail = await apiGet<ReelbyDetail>(
    providerContext,
    undefined,
    `titles/${parsed.type}/${resolvedId}`,
  );
  const title = (detail?.title || "").trim();
  if (!detail || !title) {
    throw new Error(
      `Reelby: could not read title for ${parsed.type}/${parsed.id}`,
    );
  }

  const isSeries = parsed.type === "tv";
  const poster = detail.poster || "";
  const backdrop = detail.backdrop || detail.logo || "";

  const imdbId =
    (typeof detail.imdbId === "string" && detail.imdbId) || "";

  const rating =
    typeof detail.score === "number" && detail.score > 0
      ? detail.score.toFixed(1)
      : undefined;
  const year =
    (typeof detail.year === "number" && detail.year > 0
      ? String(detail.year)
      : detail.releaseDate?.match(/\d{4}/)?.[0]) || undefined;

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
    ...(detail.isAnime ? { isAnime: true } : {}),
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
