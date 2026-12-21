import { Info, ProviderContext } from "../types";
import {
  apiGet,
  episodesMenuLink,
  getApiBase,
  movieStreamLink,
  parseDetailLink,
  tmdbGet,
  tmdbImage,
} from "./shared";

// 7Movies detail metadata comes from the site API (verified live
// 2026-12-21):
//   GET /api/detail?id={id}&type={movie|tv} -> {detail, episodes}
// `detail` is TMDB-shaped (title/name, poster_path, backdrop_path,
// logo_path, genres[{id,name}], credits.cast, vote_average,
// release_date/first_air_date, imdb_id for movies). TV detail omits
// external_ids, so the IMDb id is filled in from the shared TMDB
// proxy. Movies get a direct stream link; series get an
// episodesLink menu whose per-episode links episodes.ts produces.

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
  logo_path?: string | null;
  imdb_id?: string;
  external_ids?: { imdb_id?: string };
  genres?: TmdbGenre[];
  vote_average?: number;
  release_date?: string;
  first_air_date?: string;
  original_language?: string;
  credits?: { cast?: { name?: string }[] };
}

interface DetailResponse {
  detail?: TmdbDetail;
  episodes?: unknown[];
}

interface TmdbDetailLite {
  imdb_id?: string;
  external_ids?: { imdb_id?: string };
}

async function lookupImdbId(
  providerContext: ProviderContext,
  type: "movie" | "tv",
  id: string,
): Promise<string> {
  try {
    const data = await tmdbGet<TmdbDetailLite>(
      providerContext,
      undefined,
      `${type}/${id}`,
      type === "tv" ? { append_to_response: "external_ids" } : {},
    );
    return (
      (typeof data?.imdb_id === "string" && data.imdb_id) ||
      data?.external_ids?.imdb_id ||
      ""
    );
  } catch {
    return "";
  }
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
    throw new Error(`7Movies: unrecognized media link "${link}"`);
  }
  const base = await getApiBase(providerContext);
  const pageUrl = `${base}/${parsed.type}/${parsed.id}`;

  const data = await apiGet<DetailResponse>(providerContext, undefined, "detail", {
    id: parsed.id,
    type: parsed.type,
  });
  const detail = data?.detail;
  const title = (detail?.title || detail?.name || "").trim();
  if (!detail || !title) {
    throw new Error(
      `7Movies: could not read title for ${parsed.type}/${parsed.id}`,
    );
  }

  const isSeries = parsed.type === "tv";
  const poster = tmdbImage(detail.poster_path, "w500");
  const backdrop = tmdbImage(detail.backdrop_path, "w780");
  const logo = tmdbImage(detail.logo_path, "w500");

  const siteImdbId =
    typeof detail.imdb_id === "string" && detail.imdb_id
      ? detail.imdb_id
      : detail.external_ids?.imdb_id || "";
  const imdbId = siteImdbId || (await lookupImdbId(providerContext, parsed.type, parsed.id));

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
    ...(logo ? { logo } : {}),
    synopsis: (detail.overview || "").trim(),
    ...(isAnime ? { isAnime: true } : {}),
    imdbId,
    tmdbId: parsed.id,
    type: isSeries ? "series" : "movie",
    ...(tags && tags.length ? { tags } : {}),
    ...(cast && cast.length ? { cast } : {}),
    ...(rating ? { rating } : {}),
    linkList,
    webUrl: pageUrl,
  };
}

