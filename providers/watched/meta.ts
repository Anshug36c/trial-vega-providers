import { Info, ProviderContext } from "../types";
import {
  episodesMenuLink,
  extractItemObject,
  fetchFlightText,
  getSiteBase,
  movieStreamLink,
  parseDetailLink,
  postLink,
  tmdbImage,
} from "./shared";

// Watched detail metadata (verified live 2026-12-21):
// the /browse/{movie|tv}/{id} SSR page embeds a rich
// "item" object in its RSC flight payload (title,
// overview, poster/backdrop TMDB paths, rating,
// releaseDate, genres by name, cast[{name,role}...],
// seasons for TV). The item carries no IMDb id.
// Movies get a direct stream link; series get an
// episodesLink menu.

interface WatchedCastEntry {
  name?: string;
  role?: string;
}

interface WatchedItem {
  id?: number;
  type?: string;
  title?: string;
  overview?: string;
  poster?: string | null;
  backdrop?: string | null;
  rating?: number;
  releaseDate?: string;
  genres?: string[];
  originalLanguage?: string;
  cast?: WatchedCastEntry[];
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
    throw new Error(`Watched: unrecognized media link "${link}"`);
  }
  const resolvedId = parsed.id;
  const base = await getSiteBase(providerContext);

  const flight = await fetchFlightText(
    providerContext,
    undefined,
    `${base}/browse/${parsed.type}/${resolvedId}`,
  );
  const detail = extractItemObject(flight) as WatchedItem | null;
  const title = (detail?.title || "").trim();
  if (!detail || !title) {
    throw new Error(
      `Watched: could not read title for ${parsed.type}/${parsed.id}`,
    );
  }

  const isSeries = parsed.type === "tv";
  const poster = tmdbImage(detail.poster, "w500");
  const backdrop = tmdbImage(detail.backdrop, "w780");

  const rating =
    typeof detail.rating === "number" && detail.rating > 0
      ? detail.rating.toFixed(1)
      : undefined;
  const dateStr = detail.releaseDate || "";
  const year = dateStr.match(/\d{4}/)?.[0];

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
    detail.originalLanguage === "ja" &&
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
    imdbId: "",
    tmdbId: resolvedId,
    type: isSeries ? "series" : "movie",
    ...(tags && tags.length ? { tags } : {}),
    ...(cast && cast.length ? { cast } : {}),
    ...(rating ? { rating } : {}),
    linkList,
    webUrl: postLink(base, parsed.type, Number(resolvedId)),
  };
};
