import { EpisodeLink, ProviderContext } from "../types";
import { episodeStreamLink, tmdbGet, tmdbImage } from "./shared";

// GreyBox episode listing (verified live 2026-12-21):
// Detail SSR exposes only season-1 watch links, so
// seasons/episodes come from TMDB-direct (standard
// TMDB season shapes). Rows are emitted season by
// season, ascending; each link is an opaque
// stream.ts link: greybox:tv:{id}:{season}:{episode}.

interface TmdbSeasonSummary {
  season_number?: number;
}

interface TmdbTvDetail {
  seasons?: TmdbSeasonSummary[];
  number_of_seasons?: number;
}

interface TmdbEpisode {
  episode_number?: number;
  name?: string;
  still_path?: string | null;
  overview?: string;
}

interface SeasonResponse {
  episodes?: TmdbEpisode[];
}

export const getEpisodes = async function ({
  url,
  providerContext,
}: {
  url: string;
  providerContext: ProviderContext;
}): Promise<EpisodeLink[]> {
  const m = url.match(/^greybox:menu:(\d+)$/);
  if (!m) {
    throw new Error(`GreyBox: unrecognized episodes link "${url}"`);
  }
  const id = m[1];

  const detail = await tmdbGet<TmdbTvDetail>(
    providerContext,
    undefined,
    `tv/${id}`,
  );
  let seasonNumbers = (Array.isArray(detail?.seasons) ? detail.seasons : [])
    .map((s) => s?.season_number)
    .filter((n): n is number => typeof n === "number" && Number.isFinite(n) && n > 0)
    .sort((a, b) => a - b);
  if (seasonNumbers.length === 0) {
    const count =
      typeof detail?.number_of_seasons === "number" && detail.number_of_seasons > 0
        ? Math.min(Math.floor(detail.number_of_seasons), 100)
        : 30;
    seasonNumbers = Array.from({ length: count }, (_, i) => i + 1);
  }

  const links: EpisodeLink[] = [];

  for (const season of seasonNumbers) {
    let episodes: TmdbEpisode[] = [];
    try {
      const seasonData = await tmdbGet<SeasonResponse>(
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
        title: `S${season} E${epNum} \u2014 ${epTitle}`,
        link: episodeStreamLink(id, season, epNum),
        description: (ep.overview || "").trim(),
        image: tmdbImage(ep.still_path, "w300"),
      });
    }
  }

  if (links.length === 0) {
    throw new Error(`GreyBox: no episodes found for series ${id}`);
  }
  return links;
};
