import { EpisodeLink, ProviderContext } from "../types";
import {
  episodeStreamLink,
  extractItemObject,
  fetchFlightText,
  getSiteBase,
  tmdbImage,
} from "./shared";

// Watched episode listing (verified live 2026-12-21):
// the /browse/tv/{id} SSR flight embeds item.seasons[]
// with episodes only for the requested season (S1 by
// default). Per-season pages /browse/tv/{id}?s={n}
// embed that season's episodes. Season 0 (Specials) is
// skipped. Rows season by season, ascending; each link
// is an opaque stream.ts link: watched:tv:{id}:{s}:{e}.

interface WatchedEpisode {
  number?: number;
  name?: string;
  overview?: string;
  still?: string | null;
}

interface WatchedSeason {
  number?: number;
  episodeCount?: number;
  episodes?: WatchedEpisode[];
}

interface WatchedItem {
  seasons?: WatchedSeason[];
}

async function fetchSeasons(
  providerContext: ProviderContext,
  signal: AbortSignal | undefined,
  base: string,
  id: string,
  seasonParam?: number,
): Promise<WatchedSeason[]> {
  const url =
    seasonParam === undefined
      ? `${base}/browse/tv/${id}`
      : `${base}/browse/tv/${id}?s=${seasonParam}`;
  const flight = await fetchFlightText(providerContext, signal, url);
  const item = extractItemObject(flight) as WatchedItem | null;
  return Array.isArray(item?.seasons) ? item.seasons : [];
}

export const getEpisodes = async function ({
  url,
  providerContext,
}: {
  url: string;
  providerContext: ProviderContext;
}): Promise<EpisodeLink[]> {
  const m = url.match(/^watched:menu:(\d+)$/);
  if (!m) {
    throw new Error(`Watched: unrecognized episodes link "${url}"`);
  }
  const id = m[1];
  const base = await getSiteBase(providerContext);

  const baseSeasons = await fetchSeasons(providerContext, undefined, base, id);
  const seasonNumbers = baseSeasons
    .map((s) => s?.number)
    .filter((n): n is number => typeof n === "number" && Number.isFinite(n) && n > 0)
    .sort((a, b) => a - b);

  if (seasonNumbers.length === 0) {
    throw new Error(`Watched: no seasons found for series ${id}`);
  }

  const links: EpisodeLink[] = [];

  for (const season of seasonNumbers) {
    let episodes: WatchedEpisode[] = [];
    const embedded = baseSeasons.find((s) => s?.number === season)?.episodes;
    if (Array.isArray(embedded) && embedded.length > 0) {
      episodes = embedded;
    } else {
      try {
        const seasons = await fetchSeasons(
          providerContext, undefined, base, id, season,
        );
        const found = seasons.find((s) => s?.number === season)?.episodes;
        if (Array.isArray(found)) episodes = found;
      } catch {
        episodes = [];
      }
    }
    if (episodes.length === 0) continue;

    const sorted = [...episodes].sort(
      (a, b) => (a.number ?? 0) - (b.number ?? 0),
    );
    for (const ep of sorted) {
      const epNum =
        typeof ep.number === "number" && ep.number > 0 ? ep.number : null;
      if (!epNum) continue;
      const epTitle = (ep.name || `Episode ${epNum}`).trim();
      links.push({
        title: `S${season} E${epNum} — ${epTitle}`,
        link: episodeStreamLink(id, season, epNum),
        description: (ep.overview || "").trim(),
        image: tmdbImage(ep.still, "w300"),
      });
    }
  }

  if (links.length === 0) {
    throw new Error(`Watched: no episodes found for series ${id}`);
  }
  return links;
};
