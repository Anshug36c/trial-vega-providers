import { Info, ProviderContext } from "../types";
import {
  episodesMenuLink,
  extractDetail,
  getApiBase,
  movieStreamLink,
  parseDetailLink,
  tmdbImage,
} from "./shared";

// Cinezo detail pages are Next.js server-rendered pages whose RSC flight
// payload embeds a serialized `t` object with title/poster/genres/
// seasons/imdbId. We parse that object (see shared.extractDetail) instead
// of scraping the DOM.
//
// Movies get a direct stream link; series get an episodesLink menu whose
// per-episode links episodes.ts produces. Both ultimately resolve through
// the Cinezo player's server backends in stream.ts.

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
    throw new Error(`Cinezo: unrecognized media link "${link}"`);
  }
  const base = await getApiBase(providerContext);
  const pageUrl = `${base}/${parsed.type}/${parsed.id}`;
  const { data } = await providerContext.axios.get<string>(pageUrl, {
    headers: { "User-Agent": "", Referer: `${base}/` },
    responseType: "text",
    timeout: 30000,
  });

  const detail = extractDetail(typeof data === "string" ? data : String(data ?? ""));
  const t = detail?.t;

  const fallbackTitle = (typeof data === "string" ? data : "")
    .match(/<title[^>]*>([^<]*)<\/title>/i)?.[1]
    ?.replace(/\s*—\s*Cinezo\s*$/i, "")
    .trim();

  const title = (t?.title || fallbackTitle || "").trim();
  if (!title) {
    throw new Error(`Cinezo: could not read title for ${parsed.type}/${parsed.id}`);
  }

  const isSeries = parsed.type === "tv";
  const poster = tmdbImage(t?.poster, "w500");
  const backdrop = tmdbImage(t?.backdrop, "w780");
  const logo = tmdbImage(t?.logo, "original");

  const rating =
    typeof t?.vote === "number" && t.vote > 0 ? t.vote.toFixed(1) : undefined;
  const yearMatch = (t?.releaseDate || t?.year || "").match(/\d{4}/);
  const year = yearMatch ? yearMatch[0] : undefined;

  const tags = Array.isArray(t?.genres)
    ? t.genres.filter((g) => typeof g === "string" && g.trim().length > 0)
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

  // Cinezo's slim `t` object has no overview; the page's meta
  // description carries the full synopsis (verified live).
  const metaDescription = (typeof data === "string" ? data : "")
    .match(/<meta name="description" content="([^"]*)"/i)?.[1]
    ?.replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .trim();
  const synopsis = (t?.overview || metaDescription || "").trim();

  return {
    title,
    image: poster || backdrop,
    ...(poster ? { poster } : {}),
    ...(logo ? { logo } : {}),
    synopsis,
    imdbId: typeof t?.imdbId === "string" ? t.imdbId : "",
    tmdbId: parsed.id,
    type: isSeries ? "series" : "movie",
    ...(tags && tags.length ? { tags } : {}),
    ...(rating ? { rating } : {}),
    linkList,
    webUrl: pageUrl,
  };
};
