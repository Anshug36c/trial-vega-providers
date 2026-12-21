import { EpisodeLink, ProviderContext } from "../types";
import { episodeStreamLink, apiGet, tmdbImage } from "./shared";

// Rivo episode listing (verified live 2026-12-21):
// TV details expose seasons[]; episodes come from
// tv/{id}/season/{n} (TMDB-standard season shape).
// Rows are emitted season by season, ascending;
// each link is an opaque stream.ts link:
// rivo:tv:{id}:{season}:{episode}.

interface RivoSeasonSummary {
  season_number?: number;
}

interface RivoTvDetail {
  seasons?: RivoSeasonSummary[];
  numberOfSeasons?: number;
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
  const m = url.match(/^rivo:menu:(\d+)$/);
  if (!m) {
    throw new Error(`Rivo: unrecognized episodes link "${url}"`);
  }
  const id = m[1];

  const detail = await apiGet<RivoTvDetail>(
    providerContext,
    undefined,
    `details/tv/${id}`,
  );
  let seasonNumbers = (Array.isArray(detail?.seasons) ? detail.seasons : [])
    .map((s) => s?.season_number)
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
    let episodes: TmdbEpisode[] = [];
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
    throw new Error(`Rivo: no episodes found for series ${id}`);
  }
  return links;
};
