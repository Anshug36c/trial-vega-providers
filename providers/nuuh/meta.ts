import { Info, ProviderContext } from "../types";
import {
  episodesMenuLink,
  getSiteBase,
  movieStreamLink,
  parseDetailLink,
  postLink,
  apiGet,
  tmdbGet,
  tmdbImage,
} from "./shared";

// Nuuh detail metadata (verified live 2026-12-21):
// GET tmdb?action=details&id=&type= returns a
// trimmed TMDB object (title/name, overview,
// poster/backdrop/logo paths, genres[{id,name}],
// vote_average, credits{cast} for TV, and
// number_of_seasons for TV). No IMDb id is exposed.
// Movies get a direct stream link; series get an
// episodesLink menu.

interface NuuhGenre {
  id?: number;
  name?: string;
}

interface NuuhDetail {
  title?: string;
  name?: string;
  overview?: string;
  poster_path?: string | null;
  backdrop_path?: string | null;
  logo_path?: string | null;
  media_type?: string;
  genres?: NuuhGenre[];
  vote_average?: number;
  release_date?: string;
  first_air_date?: string;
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
    throw new Error(`Nuuh: unrecognized media link "${link}"`);
  }
  const resolvedId = parsed.id;
  const base = await getSiteBase(providerContext);

  const detail = await apiGet<NuuhDetail>(
    providerContext,
    undefined,
    "tmdb",
    { action: "details", id: resolvedId, type: parsed.type },
  );
  const title = (detail?.title || detail?.name || "").trim();
  if (!detail || !title) {
    throw new Error(
      `Nuuh: could not read title for ${parsed.type}/${parsed.id}`,
    );
  }

  // The proxy detail omits IMDb ids; fill from
  // TMDB direct (best-effort).
  let imdbId = "";
  try {
    const tmdbDetail = await tmdbGet<{
      imdb_id?: string;
      external_ids?: { imdb_id?: string };
    }>(
      providerContext,
      undefined,
      `${parsed.type}/${resolvedId}`,
      parsed.type === "tv" ? { append_to_response: "external_ids" } : {},
    );
    imdbId =
      (typeof tmdbDetail?.imdb_id === "string" && tmdbDetail.imdb_id) ||
      tmdbDetail?.external_ids?.imdb_id ||
      "";
  } catch {
    imdbId = "";
  }

  const isSeries = parsed.type === "tv";
  const poster = tmdbImage(detail.poster_path, "w500");
  const backdrop =
    tmdbImage(detail.backdrop_path, "w780") ||
    tmdbImage(detail.logo_path, "w780");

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
