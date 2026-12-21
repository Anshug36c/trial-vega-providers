import { Info, ProviderContext } from "../types";
import {
  apiGet,
  episodesMenuLink,
  getSiteBase,
  movieQueryLink,
  movieStreamLink,
  parseDetailLink,
  postLink,
  resolveTmdbId,
  tmdbImage,
} from "./shared";

// BingeBang detail metadata comes from the site API
// (verified live 2026-12-21): /movie/{id} and /tv/{id} with
// credits, keyed by INTERNAL ids and carrying no imdb/tmdb
// ids — those are resolved best-effort via a TMDB title+year
// search (shared.resolveTmdbId). Movies get a direct stream
// link; series get an episodesLink menu whose per-episode
// links episodes.ts produces.

interface TmdbGenre {
  id?: number;
  name?: string;
}

interface TmdbDetail {
  title?: string;
  name?: string;
  year?: number;
  url?: string;
  overview?: string;
  poster_path?: string | null;
  backdrop_path?: string | null;
  imdb_id?: string;
  external_ids?: { imdb_id?: string };
  genres?: TmdbGenre[];
  vote_average?: number;
  release_date?: string;
  first_air_date?: string;
  original_language?: string;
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
    throw new Error(`BingeBang: unrecognized media link "${link}"`);
  }
  const base = await getSiteBase(providerContext);

  const detail = await apiGet<TmdbDetail>(
    providerContext,
    undefined,
    parsed.type === "tv" ? `tv/${parsed.id}` : `movie/${parsed.id}`,
  );
  const title = (detail?.title || detail?.name || "").trim();
  if (!detail || !title) {
    throw new Error(
      `BingeBang: could not read title for ${parsed.type}/${parsed.id}`,
    );
  }

  const isSeries = parsed.type === "tv";
  const poster = tmdbImage(detail.poster_path, "w500");
  const backdrop = tmdbImage(detail.backdrop_path, "w780");


  const rating =
    typeof detail.vote_average === "number" && detail.vote_average > 0
      ? detail.vote_average.toFixed(1)
      : undefined;
  const dateStr = detail.release_date || detail.first_air_date || "";
  const year = dateStr.match(/\d{4}/)?.[0];

  const resolved = await resolveTmdbId(
    providerContext,
    undefined,
    parsed.type,
    title,
    year || "",
  ).catch(() => null);

  const imdbId =
    resolved?.imdbId ||
    (typeof detail.imdb_id === "string" && detail.imdb_id) ||
    detail.external_ids?.imdb_id ||
    "";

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
    (Array.isArray(tags) && tags.includes("Animation"));

  const linkList = isSeries
    ? [
        {
          title,
          ...(year ? { quality: year } : {}),
          episodesLink: episodesMenuLink(parsed.id),
        },
      ]
    : [
        {
          title,
          ...(year ? { quality: year } : {}),
          directLinks: [
            {
              title: "Watch Now",
              link: resolved?.tmdbId
                ? movieStreamLink(resolved.tmdbId)
                : movieQueryLink(title, year || ""),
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
    ...(resolved?.tmdbId ? { tmdbId: resolved.tmdbId } : {}),
    type: isSeries ? "series" : "movie",
    ...(tags && tags.length ? { tags } : {}),
    ...(cast && cast.length ? { cast } : {}),
    ...(rating ? { rating } : {}),
    linkList,
    webUrl: detail.url
      ? `${base}${detail.url}`
      : postLink(base, parsed.type, Number(parsed.id)),
  };
}
