import { EpisodeLink, ProviderContext } from "../types";
import {
  apiGet,
  episodeStreamLink,
  tmdbImage,
} from "./shared";

// Cuebox episode listing via the site catalog API (verified
// live 2026-12-21): season summaries come from
// GET /api/catalog/title/tv/{id} (item.seasons), episodes
// from GET /api/catalog/title/tv/{id}/seasons/{n}.
// Season 0 (Specials) is skipped. Each ep link is an opaque
// stream.ts link: cuebox:tv:{id}:{season}:{episode}.

interface SeasonSummary {
  number?: number;
  episodeCount?: number;
}

interface TitleResponse {
  item?: { seasons?: SeasonSummary[] };
}

interface CatalogEpisode {
  number?: number;
  title?: string;
  overview?: string;
  still?: string | null;
}

interface SeasonResponse {
  episodes?: CatalogEpisode[];
}

export const getEpisodes = async function ({
  url,
  providerContext,
}: {
  url: string;
  providerContext: ProviderContext;
}): Promise<EpisodeLink[]> {
  const m = url.match(/^cuebox:menu:(\d+)$/);
  if (!m) {
    throw new Error(`Cuebox: unrecognized episodes link "${url}"`);
  }
  const id = m[1];

  const detail = await apiGet<TitleResponse>(
    providerContext,
    undefined,
    `title/tv/${id}`,
  );
  const seasonNumbers = (Array.isArray(detail?.item?.seasons)
    ? detail.item.seasons
    : []
  )
    .map((s) => s?.number)
    .filter((n): n is number => typeof n === "number" && Number.isFinite(n) && n > 0)
    .sort((a, b) => a - b);

  if (seasonNumbers.length === 0) {
    throw new Error(`Cuebox: no seasons found for series ${id}`);
  }

  const links: EpisodeLink[] = [];

  for (const season of seasonNumbers) {
    let episodes: CatalogEpisode[] = [];
    try {
      const seasonData = await apiGet<SeasonResponse>(
        providerContext,
        undefined,
        `title/tv/${id}/seasons/${season}`,
      );
      if (Array.isArray(seasonData?.episodes)) episodes = seasonData.episodes;
    } catch {
      episodes = [];
    }
    if (episodes.length === 0) continue;

    const sorted = [...episodes].sort(
      (a, b) => (a.number ?? 0) - (b.number ?? 0),
    );
    for (const ep of sorted) {
      const epNum =
        typeof ep.number === "number" && ep.number > 0 ? ep.number : null;
      if (!epNum) continue;
      const epTitle = (ep.title || `Episode ${epNum}`).trim();
      links.push({
        title: `S${season} E${epNum} — ${epTitle}`,
        link: episodeStreamLink(id, season, epNum),
        description: (ep.overview || "").trim(),
        image: tmdbImage(ep.still, "w300"),
      });
    }
  }

  if (links.length === 0) {
    throw new Error(`Cuebox: no episodes found for series ${id}`);
  }
  return links;
};
