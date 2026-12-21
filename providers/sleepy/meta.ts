import { Info, ProviderContext } from "../types";
import {
  episodesMenuLink,
  getSiteBase,
  movieStreamLink,
  parseDetailLink,
  postLink,
  tmdbGet,
  tmdbImage,
} from "./shared";

// Sleepy detail metadata comes from TMDB (verified
// live 2026-12-21): standard TMDB /3/movie|tv/{id} payloads.
// Movies: imdb_id inline. TV: external_ids via
// append_to_response. Movies get a direct stream link; series get
// an episodesLink menu whose per-episode links episodes.ts
// produces.

interface TmdbListLike {
  results?: Array<{
    id?: number;
    original_language?: string;
    genre_ids?: number[];
  }>;
}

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
    throw new Error(`Sleepy: unrecognized media link "${link}"`);
  }
  const base = await getSiteBase(providerContext);

  // Anime links (/a/{slug}-{anilistId}) carry AniList ids.
  // Resolve AniList id -> title (GraphQL, no key) -> TMDB
  // tv match, then read the TMDB record like a normal show.
  let resolvedId = parsed.id;
  if (parsed.isAnimeLink) {
    let animeTitle = parsed.slugTitle || "";
    try {
      const { data } = await providerContext.axios.post(
        "https://graphql.anilist.co",
        {
          query:
            "query ($id: Int) { Media(id: $id, type: ANIME) { title { english romaji } } }",
          variables: { id: Number(parsed.id) },
        },
        {
          headers: {
            ...providerContext.commonHeaders,
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          timeout: 30000,
        },
      );
      const t = (data as any)?.data?.Media?.title;
      animeTitle = t?.english || t?.romaji || animeTitle;
    } catch {
      // fall back to the slug-derived title below
    }
    const found = await tmdbGet<TmdbListLike>(
      providerContext,
      undefined,
      "search/tv",
      { query: animeTitle },
    ).catch(() => null);
    const hit = (found?.results ?? []).find(
      (r) =>
        r &&
        typeof r.id === "number" &&
        (r.original_language === "ja" ||
          (Array.isArray(r.genre_ids) && r.genre_ids.includes(16))),
    );
    if (hit) resolvedId = String(hit.id);
  }


  const detail = await tmdbGet<TmdbDetail>(
    providerContext,
    undefined,
    `${parsed.type}/${resolvedId}`,
    {
      append_to_response:
        parsed.type === "tv" ? "external_ids,credits" : "credits",
    },
  );
  const title = (detail?.title || detail?.name || "").trim();
  if (!detail || !title) {
    throw new Error(
      `Sleepy: could not read title for ${parsed.type}/${parsed.id}`,
    );
  }

  const isSeries = parsed.type === "tv";
  const poster = tmdbImage(detail.poster_path, "w500");
  const backdrop = tmdbImage(detail.backdrop_path, "w780");

  const imdbId =
    (typeof detail.imdb_id === "string" && detail.imdb_id) ||
    detail.external_ids?.imdb_id ||
    "";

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
    webUrl: postLink(base, parsed.type, Number(resolvedId), title),
  };
}
