import { EpisodeLink, ProviderContext } from "../types";
import { episodeStreamLink, apiGet, tmdbImage } from "./shared";

// Bingr episode listing (verified live 2026-12-21):
// detail seasons[{season, episodes:count}] +
// GET /episodes/{tmdbId}/{season} ->
// {season, episodes:[{episode,title,overview,still}]}.
// Season 0 (Specials) is skipped. Rows season by
// season, ascending; each link is an opaque stream.ts
// link: bingr:tv:{id}:{season}:{episode}.

interface BingrSeasonSummary {
  season?: number;
  episodes?: number;
}

interface BingrTvDetail {
  seasons?: BingrSeasonSummary[];
}

interface BingrEpisode {
  episode?: number;
  title?: string;
  name?: string;
  overview?: string;
  still?: string | null;
}

interface EpisodesResponse {
  episodes?: BingrEpisode[];
}

export const getEpisodes = async function ({
  url,
  providerContext,
}: {
  url: string;
  providerContext: ProviderContext;
}): Promise<EpisodeLink[]> {
  const m = url.match(/^bingr:menu:(\d+)$/);
  if (!m) {
    throw new Error(`Bingr: unrecognized episodes link "${url}"`);
  }
  const id = m[1];

  const detail = await apiGet<BingrTvDetail>(
    providerContext,
    undefined,
    `details/tv/${id}`,
    { v: "1" },
  );
  const seasonNumbers = (Array.isArray(detail?.seasons) ? detail.seasons : [])
    .map((s) => s?.season)
    .filter((n): n is number => typeof n === "number" && Number.isFinite(n) && n > 0)
    .sort((a, b) => a - b);

  if (seasonNumbers.length === 0) {
    throw new Error(`Bingr: no seasons found for series ${id}`);
  }

  const links: EpisodeLink[] = [];

  for (const season of seasonNumbers) {
    let episodes: BingrEpisode[] = [];
    try {
      const data = await apiGet<EpisodesResponse>(
        providerContext,
        undefined,
        `episodes/${id}/${season}`,
      );
      if (Array.isArray(data?.episodes)) episodes = data.episodes;
    } catch {
      episodes = [];
    }
    if (episodes.length === 0) continue;

    const sorted = [...episodes].sort(
      (a, b) => (a.episode ?? 0) - (b.episode ?? 0),
    );
    for (const ep of sorted) {
      const epNum =
        typeof ep.episode === "number" && ep.episode > 0 ? ep.episode : null;
      if (!epNum) continue;
      const epTitle = (ep.title || ep.name || `Episode ${epNum}`).trim();
      links.push({
        title: `S${season} E${epNum} — ${epTitle}`,
        link: episodeStreamLink(id, season, epNum),
        description: (ep.overview || "").trim(),
        image: tmdbImage(ep.still, "w300"),
      });
    }
  }

  if (links.length === 0) {
    throw new Error(`Bingr: no episodes found for series ${id}`);
  }
  return links;
};
