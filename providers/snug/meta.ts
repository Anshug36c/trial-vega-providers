import { Info, ProviderContext } from "../types";
import {
  apiGet,
  episodesMenuLink,
  fetchHtmlText,
  getSiteBase,
  movieStreamLink,
  parseDetailLink,
  postLink,
  tmdbImage,
} from "./shared";

// SnugTV detail metadata (verified live 2026-12-21)
// is assembled from two site sources:
// - JSON-LD (schema.org Movie/TVSeries) embedded in
//   the /movie|tv/{id} page: name, image, datePublished,
//   genre[], inLanguage, aggregateRating, actor[],
//   director[] (description is truncated there).
// - GET /api/title/{type}/{id}: {overview (full),
//   backdrop, logo, date, status}.
// No IMDb id is exposed by the site (imdbId "").
// Movies get a direct stream link; series get an
// episodesLink menu.

interface TitleSupplement {
  overview?: string;
  backdrop?: string | null;
  logo?: string | null;
  date?: string;
}

interface JsonLdPerson {
  name?: string;
}

interface JsonLd {
  name?: string;
  image?: string;
  datePublished?: string;
  genre?: string[];
  inLanguage?: string;
  aggregateRating?: { ratingValue?: number };
  actor?: JsonLdPerson[];
}

function parseJsonLd(html: string): JsonLd | null {
  const m = html.match(
    /<script type="application\/ld\+json">([\s\S]*?)<\/script>/,
  );
  if (!m) return null;
  try {
    const v = JSON.parse(m[1]) as JsonLd;
    return v && typeof v === "object" ? v : null;
  } catch {
    return null;
  }
}

function ogImage(html: string): string {
  const m = html.match(
    /<meta property="og:image" content="([^"]+)"/,
  );
  return m?.[1] ?? "";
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
    throw new Error(`SnugTV: unrecognized media link "${link}"`);
  }
  const resolvedId = parsed.id;
  const base = await getSiteBase(providerContext);

  const html = await fetchHtmlText(
    providerContext,
    undefined,
    `${base}/${parsed.type}/${resolvedId}`,
  );
  const ld = parseJsonLd(html);
  const title = (ld?.name || "").trim();
  if (!ld || !title) {
    throw new Error(
      `SnugTV: could not read title for ${parsed.type}/${parsed.id}`,
    );
  }

  let supplement: TitleSupplement | null = null;
  try {
    supplement = await apiGet<TitleSupplement>(
      providerContext,
      undefined,
      `title/${parsed.type}/${resolvedId}`,
    );
  } catch {
    supplement = null;
  }

  const isSeries = parsed.type === "tv";
  const poster = tmdbImage(ld.image, "w500");
  const backdrop =
    tmdbImage(supplement?.backdrop, "w780") || tmdbImage(ogImage(html), "w780");

  const ratingValue = ld.aggregateRating?.ratingValue;
  const rating =
    typeof ratingValue === "number" && ratingValue > 0
      ? ratingValue.toFixed(1)
      : undefined;
  const dateStr = ld.datePublished || supplement?.date || "";
  const year = dateStr.match(/\d{4}/)?.[0];

  const tags = Array.isArray(ld.genre)
    ? ld.genre.filter(
        (n): n is string => typeof n === "string" && n.trim().length > 0,
      )
    : undefined;

  const cast = Array.isArray(ld.actor)
    ? ld.actor
        .slice(0, 10)
        .map((c) => c?.name)
        .filter((n): n is string => typeof n === "string" && n.trim().length > 0)
    : undefined;

  const isAnime =
    Array.isArray(tags) &&
    tags.includes("Animation") &&
    typeof ld.inLanguage === "string" &&
    /japanese/i.test(ld.inLanguage);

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
    synopsis: (supplement?.overview || "").trim(),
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
