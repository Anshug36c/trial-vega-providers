import { Info, ProviderContext } from "../types";
import {
  episodesMenuLink,
  getSiteBase,
  movieStreamLink,
  parseDetailLink,
  postLink,
  apiGet,
  BUNDLED_TMDB_API_KEY,
  tmdbImage,
} from "./shared";

// ZXCStream detail metadata comes from TMDB (verified
// live 2026-12-21): standard TMDB /3/movie|tv/{id} payloads.
// Movies: imdb_id inline. TV: external_ids via
// append_to_response. Movies get a direct stream link; series get
// an episodesLink menu whose per-episode links episodes.ts
// produces.

interface TmdbGenre {
  id?: number;
  name?: string;
}

interface TmdbDetail {
  title?: string;
  name?: string;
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
    throw new Error(`ZXCStream: unrecognized media link "${link}"`);
  }
  const resolvedId = parsed.id;
  const base = await getSiteBase(providerContext);



  const detail = await apiGet<TmdbDetail>(
    providerContext,
    undefined,
    `details/${parsed.type}/${resolvedId}`,
    { image: "1", recommendation: "1", cast: "1", language: "en" },
  );
  const title = (detail?.title || detail?.name || "").trim();
  if (!detail || !title) {
    throw new Error(
      `ZXCStream: could not read title for ${parsed.type}/${parsed.id}`,
    );
  }

  const isSeries = parsed.type === "tv";
  const poster = tmdbImage(detail.poster_path, "w500");
  const backdrop = tmdbImage(detail.backdrop_path, "w780");

  let imdbId =
    (typeof detail.imdb_id === "string" && detail.imdb_id) ||
    detail.external_ids?.imdb_id ||
    "";
  // The proxy detail omits TV IMDb ids; fill from
  // TMDB-direct best-effort.
  if (!imdbId) {
    try {
      const { data } = await providerContext.axios.get<{
        imdb_id?: string;
        external_ids?: { imdb_id?: string };
      }>(`https://api.themoviedb.org/3/${parsed.type}/${resolvedId}`, {
        params: {
          api_key: BUNDLED_TMDB_API_KEY,
          append_to_response: "external_ids",
        },
        timeout: 15000,
      });
      imdbId = data?.imdb_id || data?.external_ids?.imdb_id || "";
    } catch {
      // best-effort only
    }
  }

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
    (Array.isArray(tags) && tags.includes("Animation"));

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
}
