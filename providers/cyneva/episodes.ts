import { EpisodeLink, ProviderContext } from "../types";
import { episodeStreamLink, apiGet } from "./shared";

// Cyneva episode listing (verified live 2026-12-21):
// TV details expose seasons[] ({seasonNumber});
// episodes come from media/tv/{id}/season/{n}
// ({episodes:[{episodeNumber,name,overview,
// stillUrl}]}). Rows are emitted season by season,
// ascending; each link is an opaque stream.ts
// link: cyneva:tv:{id}:{season}:{episode}.

interface CynevaSeasonSummary {
  seasonNumber?: number;
}

interface CynevaTvDetail {
  seasons?: CynevaSeasonSummary[];
  numberOfSeasons?: number;
}

interface CynevaEpisode {
  episodeNumber?: number;
  name?: string;
  stillUrl?: string;
  overview?: string;
}

interface SeasonResponse {
  episodes?: CynevaEpisode[];
}

export const getEpisodes = async function ({
  url,
  providerContext,
}: {
  url: string;
  providerContext: ProviderContext;
}): Promise<EpisodeLink[]> {
  const m = url.match(/^cyneva:menu:(\d+)$/);
  if (!m) {
    throw new Error(`Cyneva: unrecognized episodes link "${url}"`);
  }
  const id = m[1];

  const detail = await apiGet<CynevaTvDetail>(
    providerContext,
    undefined,
    `titles/tv/${id}`,
  );
  let seasonNumbers = (Array.isArray(detail?.seasons) ? detail.seasons : [])
    .map((s) => s?.seasonNumber)
    .filter((n): n is number => typeof n === "number" && Number.isFinite(n) && n > 0)
    .sort((a, b) => a - b);
  if (seasonNumbers.length === 0) {
    const count =
      typeof detail?.numberOfSeasons === "number" && detail.numberOfSeasons > 0
        ? Math.min(Math.floor(detail.numberOfSeasons), 100)
        : 30;
    seasonNumbers = Array.from({ length: count }, (_, i) => i + 1);
  }

  const links: EpisodeLink[] = [];

  for (const season of seasonNumbers) {
    let episodes: CynevaEpisode[] = [];
    try {
      const seasonData = await apiGet<SeasonResponse>(
        providerContext,
        undefined,
        `titles/tv/${id}/season/${season}`,
      );
      if (Array.isArray(seasonData?.episodes)) episodes = seasonData.episodes;
    } catch {
      episodes = [];
    }
    if (episodes.length === 0) continue;

    const sorted = [...episodes].sort(
      (a, b) => (a.episodeNumber ?? 0) - (b.episodeNumber ?? 0),
    );
    for (const ep of sorted) {
      const epNum =
        typeof ep.episodeNumber === "number" && ep.episodeNumber > 0
          ? ep.episodeNumber
          : null;
      if (!epNum) continue;
      const epTitle = (ep.name || `Episode ${epNum}`).trim();
      links.push({
        title: `S${season} E${epNum} \u2014 ${epTitle}`,
        link: episodeStreamLink(id, season, epNum),
        description: (ep.overview || "").trim(),
        image: ep.stillUrl || "",
      });
    }
  }

  if (links.length === 0) {
    throw new Error(`Cyneva: no episodes found for series ${id}`);
  }
  return links;
};
