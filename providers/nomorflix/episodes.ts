import { EpisodeLink, ProviderContext } from "../types";
import { episodeStreamLink, apiGet } from "./shared";

// NomorFlix episode listing (verified live
// 2026-12-21): detail seasons[] (skip 0) +
// metadata/tv/{id}/season/{n} -> {episodes:[...]}
// with TMDB-standard episode objects. Rows are
// emitted season by season, ascending; each link
// is an opaque stream.ts link:
// nomorflix:tv:{id}:{season}:{episode}.

interface SvSeasonSummary {
  season_number?: number;
  episode_count?: number;
}

interface SvTvDetail {
  seasons?: SvSeasonSummary[];
}

interface SvEpisode {
  episode_number?: number;
  name?: string;
  still?: string;
  overview?: string;
}

interface SeasonResponse {
  episodes?: SvEpisode[];
}

export const getEpisodes = async function ({
  url,
  providerContext,
}: {
  url: string;
  providerContext: ProviderContext;
}): Promise<EpisodeLink[]> {
  const m = url.match(/^nomorflix:menu:(\d+)$/);
  if (!m) {
    throw new Error(`NomorFlix: unrecognized episodes link "${url}"`);
  }
  const id = m[1];

  const detail = await apiGet<SvTvDetail>(
    providerContext,
    undefined,
    `metadata/tv/${id}`,
  );
  const seasonNumbers = (Array.isArray(detail?.seasons) ? detail.seasons : [])
    .map((s) => s?.season_number)
    .filter((n): n is number => typeof n === "number" && Number.isFinite(n) && n > 0)
    .sort((a, b) => a - b);

  if (seasonNumbers.length === 0) {
    throw new Error(`NomorFlix: no seasons found for series ${id}`);
  }

  const links: EpisodeLink[] = [];

  for (const season of seasonNumbers) {
    let episodes: SvEpisode[] = [];
    try {
      const seasonData = await apiGet<SeasonResponse>(
        providerContext,
        undefined,
        `metadata/tv/${id}/season/${season}`,
      );
      if (Array.isArray(seasonData?.episodes)) episodes = seasonData.episodes;
    } catch {
      episodes = [];
    }
    if (episodes.length === 0) continue;

    const sorted = [...episodes].sort(
      (a, b) => (a.episode_number ?? 0) - (b.episode_number ?? 0),
    );
    for (const ep of sorted) {
      const epNum =
        typeof ep.episode_number === "number" && ep.episode_number > 0
          ? ep.episode_number
          : null;
      if (!epNum) continue;
      const epTitle = (ep.name || `Episode ${epNum}`).trim();
      links.push({
        title: `S${season} E${epNum} — ${epTitle}`,
        link: episodeStreamLink(id, season, epNum),
        description: (ep.overview || "").trim(),
        image: ep.still || "",
      });
    }
  }

  if (links.length === 0) {
    throw new Error(`NomorFlix: no episodes found for series ${id}`);
  }
  return links;
};
