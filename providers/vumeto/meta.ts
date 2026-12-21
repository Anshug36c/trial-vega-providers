import { Info, ProviderContext } from "../types";
import {
  animeEpisodeStreamLink,
  animeMovieStreamLink,
  apiGet,
  episodeStreamLink,
  episodesMenuLink,
  getApiBase,
  movieStreamLink,
  parseDetailLink,
  tmdbGet,
} from "./shared";

// Vumeto detail metadata (verified live 2026-12-21):
//   GET /api/title?id={id}&type={movie|tv} -> {item}
// Items carry title/poster/backdrop/logo/genres/cast (name+character)/
// rating/votes/runtime/countries/studios. No imdb id — filled in from
// the shared TMDB proxy (db.wecollege.net/3, external_ids) so Vega
// trackers work.
//
// Movies get a direct stream link; series get an episodesLink menu
// whose per-episode links episodes.ts produces. Anime (kind=anime)
// uses the anime link shapes so stream.ts routes it to the AniEmbed
// provider. The `type` param for /api/title is movie|tv by route kind.

interface TitleItem {
  id?: number;
  kind?: string;
  type?: string;
  title?: string;
  overview?: string;
  poster?: string;
  backdrop?: string;
  logo?: string;
  genres?: string[];
  cast?: { name?: string }[];
  rating?: number;
  votes?: number;
  runtime?: number;
  year?: string;
  date?: string;
}

interface TitleResponse {
  item?: TitleItem;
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
  const parsed = parseDetailLink(link);
  if (!parsed) {
    throw new Error(`Vumeto: unrecognized media link "${link}"`);
  }
  const base = await getApiBase(providerContext);
  const pageUrl = `${base}/#/${parsed.isAnime ? "anime" : parsed.type === "movie" ? "movies" : "series"}/${parsed.id}`;

  const data = await apiGet<TitleResponse>(
    providerContext,
    undefined,
    "title",
    { id: parsed.id, type: parsed.type },
  );
  const item = data?.item;
  const title = (item?.title || "").trim();
  if (!item || !title) {
    throw new Error(
      `Vumeto: could not read title for ${parsed.type}/${parsed.id}`,
    );
  }

  const isSeries = parsed.type === "tv";
  const isAnime = parsed.isAnime || item.kind === "anime";
  const poster = typeof item.poster === "string" ? item.poster : "";
  const backdrop = typeof item.backdrop === "string" ? item.backdrop : "";
  const logo = typeof item.logo === "string" ? item.logo : "";

  const [imdbId] = await Promise.all([
    lookupImdbId(providerContext, parsed.type, parsed.id),
  ]);

  const rating =
    typeof item.rating === "number" && item.rating > 0
      ? item.rating.toFixed(1)
      : undefined;
  const year =
    (typeof item.year === "string" && item.year.match(/\d{4}/)?.[0]) ||
    (typeof item.date === "string" && item.date.match(/\d{4}/)?.[0]) ||
    undefined;

  const tags = Array.isArray(item.genres)
    ? item.genres.filter(
        (g): g is string => typeof g === "string" && g.trim().length > 0,
      )
    : undefined;

  const cast = Array.isArray(item.cast)
    ? item.cast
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
              link: isAnime
                ? animeMovieStreamLink(parsed.id)
                : movieStreamLink(parsed.id),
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
    synopsis: (item.overview || "").trim(),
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
};
