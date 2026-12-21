import { EpisodeLink, ProviderContext } from "../types";
import { apiGet, episodeStreamLink, tmdbImage } from "./shared";

// 7Movies episode listing via the site API (verified live 2026-12-21):
//   1. GET /api/detail?id={id}&type=tv          -> detail.seasons[]
//   2. GET /api/tv/{id}/season/{n}              -> episodes[] (TMDB-shaped)
// Season 0 (Specials) is skipped, matching the other providers.
// Rows are emitted season by season, ascending; each link is an
// opaque stream.ts link: sevenmovies:tv:{id}:{season}:{episode}.

interface TmdbSeasonSummary {
  season_number?: number;
  episode_count?: number;
}

interface TmdbTvDetail {
  seasons?: TmdbSeasonSummary[];
}

interface DetailResponse {
  detail?: TmdbTvDetail;
}

interface TmdbEpisode {
  episode_number?: number;
  name?: string;
  still_path?: string | null;
  overview?: string;
  air_date?: string;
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
  const m = url.match(/^sevenmovies:menu:(\d+)$/);
  if (!m) {
    throw new Error(`7Movies: unrecognized episodes link "${url}"`);
  }
  const id = m[1];

  const data = await apiGet<DetailResponse>(providerContext, undefined, "detail", {
    id,
    type: "tv",
  });
  const seasonNumbers = (Array.isArray(data?.detail?.seasons)
    ? data.detail.seasons
    : []
  )
    .map((s) => s?.season_number)
    .filter((n): n is number => typeof n === "number" && Number.isFinite(n) && n > 0)
    .sort((a, b) => a - b);

  if (seasonNumbers.length === 0) {
    throw new Error(`7Movies: no seasons found for series ${id}`);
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
    throw new Error(`7Movies: no episodes found for series ${id}`);
  }
  return links;
}
