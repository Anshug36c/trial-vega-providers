import { Info, ProviderContext } from "../types";
import {
  episodesMenuLink,
  getApiBase,
  movieStreamLink,
  parseDetailLink,
  tmdbGet,
  tmdbImage,
} from "./shared";

// FlikHub detail metadata comes from its TMDB proxy:
//   GET /api/tmdb/movie/{id}?append_to_response=external_ids,credits
//   GET /api/tv/{id}?append_to_response=external_ids,credits   (proxy path: tv/{id})
// Movies expose imdb_id directly; series need external_ids.imdb_id.
// Movies get a direct stream link; series get an episodesLink menu
// whose per-episode links episodes.ts produces (TMDB season endpoint).

interface TmdbGenre {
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
  credits?: { cast?: { name?: string }[] };
  created_by?: { name?: string }[];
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
  const parsed = parseDetailLink(link);
  if (!parsed) {
    throw new Error(`FlikHub: unrecognized media link "${link}"`);
  }
  const base = await getApiBase(providerContext);
  const pageUrl = `${base}/${parsed.type}/${parsed.id}`;

  const data = await tmdbGet<TmdbDetail>(
    providerContext,
    undefined,
    `${parsed.type}/${parsed.id}`,
    { append_to_response: "external_ids,credits" },
  );

  const title = (data?.title || data?.name || "").trim();
  if (!title) {
    throw new Error(
      `FlikHub: could not read title for ${parsed.type}/${parsed.id}`,
    );
  }

  const isSeries = parsed.type === "tv";
  const poster = tmdbImage(data?.poster_path, "w500");
  const backdrop = tmdbImage(data?.backdrop_path, "w780");
  const imdbId =
    (typeof data?.imdb_id === "string" && data.imdb_id) ||
    data?.external_ids?.imdb_id ||
    "";

  const rating =
    typeof data?.vote_average === "number" && data.vote_average > 0
      ? data.vote_average.toFixed(1)
      : undefined;
  const dateStr = data?.release_date || data?.first_air_date || "";
  const year = dateStr.match(/\d{4}/)?.[0];

  const tags = Array.isArray(data?.genres)
    ? data.genres
        .map((g) => g?.name)
        .filter((n): n is string => typeof n === "string" && n.trim().length > 0)
    : undefined;

  const cast = Array.isArray(data?.credits?.cast)
    ? data.credits.cast
        .slice(0, 10)
        .map((c) => c?.name)
        .filter((n): n is string => typeof n === "string" && n.trim().length > 0)
    : undefined;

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
              link: movieStreamLink(parsed.id),
              type: "movie" as const,
            },
          ],
        },
      ];

  return {
    title,
    image: poster || backdrop,
    ...(poster ? { poster } : {}),
    synopsis: (data?.overview || "").trim(),
    imdbId,
    tmdbId: parsed.id,
    type: isSeries ? "series" : "movie",
    ...(tags && tags.length ? { tags } : {}),
    ...(cast && cast.length ? { cast } : {}),
    ...(rating ? { rating } : {}),
    linkList,
    webUrl: pageUrl,
  };
};
