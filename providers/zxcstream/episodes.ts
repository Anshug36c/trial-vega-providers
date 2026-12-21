import { EpisodeLink, ProviderContext } from "../types";
import { episodeStreamLink, apiGet, tmdbImage } from "./shared";

// ZXCStream episode listing via TMDB (verified live
// 2026-12-21): detail seasons + /tv/{id}/season/{n}.
// Season 0 (Specials) is skipped, matching the other providers.
// Rows are emitted season by season, ascending; each link is an
// opaque stream.ts link: zxcstream:tv:{id}:{season}:{episode}.

interface TmdbSeasonSummary {
  season_number?: number;
  episode_count?: number;
}

interface TmdbTvDetail {
  seasons?: TmdbSeasonSummary[];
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
  const m = url.match(/^zxcstream:menu:(\d+)$/);
  if (!m) {
    throw new Error(`ZXCStream: unrecognized episodes link "${url}"`);
  }
  const id = m[1];

  const detail = await apiGet<TmdbTvDetail>(
    providerContext,
    undefined,
    `details/tv/${id}`,
    { image: "1", recommendation: "1", cast: "1", language: "en" },
  );
  const seasonNumbers = (Array.isArray(detail?.seasons) ? detail.seasons : [])
    .map((s) => s?.season_number)
    .filter((n): n is number => typeof n === "number" && Number.isFinite(n) && n > 0)
    .sort((a, b) => a - b);

  if (seasonNumbers.length === 0) {
    throw new Error(`ZXCStream: no seasons found for series ${id}`);
  }

  const links: EpisodeLink[] = [];

  for (const season of seasonNumbers) {
    let episodes: TmdbEpisode[] = [];
    try {
      const seasonData = await apiGet<SeasonResponse>(
        providerContext,
        undefined,
        `season/${id}/${season}`,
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
        image: tmdbImage(ep.still_path, "w300"),
      });
    }
  }

  if (links.length === 0) {
    throw new Error(`ZXCStream: no episodes found for series ${id}`);
  }
  return links;
}
