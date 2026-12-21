import { EpisodeLink, ProviderContext } from "../types";
import { episodeStreamLink, tmdbGet, tmdbImage } from "./shared";

// Racz episode listing via the TMDB proxy:
//   1. GET https://db.wecollege.net/3/tv/{id}            -> seasons[]
//   2. GET https://db.wecollege.net/3/tv/{id}/season/{n} -> episodes[] (TMDB season detail)
// Season 0 (Specials) is skipped, matching the other providers.
// Rows are emitted season by season, ascending; each link is an opaque
// stream.ts link: racz:tv:{id}:{season}:{episode}.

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
  air_date?: string;
}

interface TmdbSeasonDetail {
  episodes?: TmdbEpisode[];
}

export const getEpisodes = async function ({
  url,
  providerContext,
}: {
  url: string;
  providerContext: ProviderContext;
}): Promise<EpisodeLink[]> {
  const m = url.match(/^racz:menu:(\d+)$/);
  if (!m) {
    throw new Error(`Racz: unrecognized episodes link "${url}"`);
  }
  const id = m[1];

  const detail = await tmdbGet<TmdbTvDetail>(providerContext, undefined, `tv/${id}`);
  const seasonNumbers = (Array.isArray(detail?.seasons) ? detail.seasons : [])
    .map((s) => s?.season_number)
    .filter((n): n is number => typeof n === "number" && Number.isFinite(n) && n > 0)
    .sort((a, b) => a - b);

  if (seasonNumbers.length === 0) {
    throw new Error(`Racz: no seasons found for series ${id}`);
  }

  const links: EpisodeLink[] = [];

  for (const season of seasonNumbers) {
    let episodes: TmdbEpisode[] = [];
    try {
      const data = await tmdbGet<TmdbSeasonDetail>(
        providerContext,
        undefined,
        `tv/${id}/season/${season}`,
      );
      if (Array.isArray(data?.episodes)) episodes = data.episodes;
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
    throw new Error(`Racz: no episodes found for series ${id}`);
  }
  return links;
};
