import { Info, ProviderContext } from "../types";
import {
  episodesMenuLink,
  getSiteBase,
  movieStreamLink,
  parseDetailLink,
  postLink,
  apiGet,
  tmdbImage,
} from "./shared";

// Bingr detail metadata (verified live 2026-12-21):
// GET /details/{movie|tv}/{tmdbId}?v=1 returns a rich
// payload (title, overview, poster/backdrop full URLs,
// rating, release_date, genres by name, cast[{name,
// character}], imdb_id, seasons[{season,episodes}]).
// Movies get a direct stream link; series get an
// episodesLink menu.

interface BingrCastEntry {
  name?: string;
  character?: string;
}

interface BingrDetail {
  title?: string;
  name?: string;
  overview?: string;
  poster?: string | null;
  backdrop?: string | null;
  imdb_id?: string;
  genres?: string[];
  rating?: number;
  release_date?: string;
  year?: string | number;
  spoken_languages?: unknown[];
  cast?: BingrCastEntry[];
}

function hasJapanese(spoken: unknown[] | undefined): boolean {
  if (!Array.isArray(spoken)) return false;
  return spoken.some((entry) => {
    if (typeof entry === "string") return /japanese/i.test(entry);
    if (entry && typeof entry === "object") {
      const o = entry as Record<string, unknown>;
      const vals = [o.name, o.english_name, o.iso_639_1];
      return vals.some((v) => typeof v === "string" && /japanese|^ja$/i.test(v));
    }
    return false;
  });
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
    throw new Error(`Bingr: unrecognized media link "${link}"`);
  }
  const resolvedId = parsed.id;
  const base = await getSiteBase(providerContext);

  const detail = await apiGet<BingrDetail>(
    providerContext,
    undefined,
    `details/${parsed.type}/${resolvedId}`,
    { v: "1" },
  );
  const title = (detail?.title || detail?.name || "").trim();
  if (!detail || !title) {
    throw new Error(
      `Bingr: could not read title for ${parsed.type}/${parsed.id}`,
    );
  }

  const isSeries = parsed.type === "tv";
  const poster = tmdbImage(detail.poster, "w500");
  const backdrop = tmdbImage(detail.backdrop, "w780");

  const imdbId =
    (typeof detail.imdb_id === "string" && detail.imdb_id) || "";

  const rating =
    typeof detail.rating === "number" && detail.rating > 0
      ? detail.rating.toFixed(1)
      : undefined;
  const dateStr =
    (typeof detail.release_date === "string" && detail.release_date) ||
    (detail.year ? String(detail.year) : "");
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
    Array.isArray(tags) &&
    tags.includes("Animation") &&
    hasJapanese(detail.spoken_languages);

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
