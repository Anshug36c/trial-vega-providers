import { EpisodeLink, ProviderContext } from "../types";
import { episodeStreamLink, apiGet, tmdbImage } from "./shared";

// Nuuh episode listing (verified live 2026-12-21):
// TV details expose number_of_seasons (no seasons
// array); episodes come from
// tmdb?action=season&tvId=&season= (TMDB season
// shape). Rows are emitted season by season,
// ascending; each link is an opaque stream.ts
// link: nuuh:tv:{id}:{season}:{episode}.

interface NuuhTvDetail {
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
  const m = url.match(/^nuuh:menu:(\d+)$/);
  if (!m) {
    throw new Error(`Nuuh: unrecognized episodes link "${url}"`);
  }
  const id = m[1];

  const detail = await apiGet<NuuhTvDetail>(
    providerContext,
    undefined,
    "tmdb",
    { action: "details", id, type: "tv" },
  );
  const count =
    typeof detail?.number_of_seasons === "number" &&
    detail.number_of_seasons > 0
      ? Math.min(Math.floor(detail.number_of_seasons), 100)
      : 30;
  const seasonNumbers = Array.from({ length: count }, (_, i) => i + 1);

  const links: EpisodeLink[] = [];

  for (const season of seasonNumbers) {
    let episodes: TmdbEpisode[] = [];
    try {
      const seasonData = await apiGet<SeasonResponse>(
        providerContext,
        undefined,
        "tmdb",
        { action: "season", tvId: id, season: String(season) },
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
    throw new Error(`Nuuh: no episodes found for series ${id}`);
  }
  return links;
};
