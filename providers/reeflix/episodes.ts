import { EpisodeLink, ProviderContext } from "../types";
import { episodeStreamLink, apiGet, tmdbImage } from "./shared";

// Reeflix episode listing via the site's content API
// (verified live 2026-12-21): detail seasons[]
// (seasonNumber) + GET /content/content/tv/{id}/season/{n}
// -> {episodes:[{episodeNumber,name,overview,stillPath}]}.
// Season 0 (Specials) is skipped. Rows are emitted
// season by season, ascending; each link is an opaque
// stream.ts link: reeflix:tv:{id}:{season}:{episode}.

interface ReeflixSeasonSummary {
  seasonNumber?: number;
  episodeCount?: number;
}

interface ReeflixTvDetail {
  seasons?: ReeflixSeasonSummary[];
}

interface ReeflixEpisode {
  episodeNumber?: number;
  name?: string;
  stillPath?: string | null;
  overview?: string;
}

interface SeasonResponse {
  episodes?: ReeflixEpisode[];
}

export const getEpisodes = async function ({
  url,
  providerContext,
}: {
  url: string;
  providerContext: ProviderContext;
}): Promise<EpisodeLink[]> {
  const m = url.match(/^reeflix:menu:(\d+)$/);
  if (!m) {
    throw new Error(`Reeflix: unrecognized episodes link "${url}"`);
  }
  const id = m[1];

  const detail = await apiGet<ReeflixTvDetail>(providerContext, undefined, `tv/${id}`);
  const seasonNumbers = (Array.isArray(detail?.seasons) ? detail.seasons : [])
    .map((s) => s?.seasonNumber)
    .filter((n): n is number => typeof n === "number" && Number.isFinite(n) && n > 0)
    .sort((a, b) => a - b);

  if (seasonNumbers.length === 0) {
    throw new Error(`Reeflix: no seasons found for series ${id}`);
  }

  const links: EpisodeLink[] = [];

  for (const season of seasonNumbers) {
    let episodes: ReeflixEpisode[] = [];
    try {
      const seasonData = await apiGet<SeasonResponse>(
        providerContext,
        undefined,
        `tv/${id}/season/${season}`,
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
        title: `S${season} E${epNum} — ${epTitle}`,
        link: episodeStreamLink(id, season, epNum),
        description: (ep.overview || "").trim(),
        image: tmdbImage(ep.stillPath, "w300"),
      });
    }
  }

  if (links.length === 0) {
    throw new Error(`Reeflix: no episodes found for series ${id}`);
  }
  return links;
};
