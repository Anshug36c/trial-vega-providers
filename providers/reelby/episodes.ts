import { EpisodeLink, ProviderContext } from "../types";
import { episodeStreamLink, apiGet } from "./shared";

// Reelby episode listing via the site content API
// (verified live 2026-12-21): detail `seasons` is a
// plain count; episodes come from
// titles/tv/{id}/season/{n} -> {episodes:[...]} with
// absolute still urls. Seasons are fetched 1..count.
// Rows are emitted season by season, ascending; each
// link is an opaque stream.ts link:
// reelby:tv:{id}:{season}:{episode}.

interface ReelbyTvDetail {
  seasons?: number | { season_number?: number }[];
}

interface ReelbyEpisode {
  number?: number;
  title?: string;
  overview?: string;
  still?: string;
}

interface SeasonResponse {
  episodes?: ReelbyEpisode[];
}

export const getEpisodes = async function ({
  url,
  providerContext,
}: {
  url: string;
  providerContext: ProviderContext;
}): Promise<EpisodeLink[]> {
  const m = url.match(/^reelby:menu:(\d+)$/);
  if (!m) {
    throw new Error(`Reelby: unrecognized episodes link "${url}"`);
  }
  const id = m[1];

  const detail = await apiGet<ReelbyTvDetail>(
    providerContext,
    undefined,
    `titles/tv/${id}`,
  );
  let seasonNumbers: number[] = [];
  if (typeof detail?.seasons === "number" && detail.seasons > 0) {
    seasonNumbers = Array.from(
      { length: Math.min(Math.floor(detail.seasons), 100) },
      (_, i) => i + 1,
    );
  } else if (Array.isArray(detail?.seasons)) {
    seasonNumbers = detail.seasons
      .map((s) => s?.season_number)
      .filter(
        (n): n is number =>
          typeof n === "number" && Number.isFinite(n) && n > 0,
      )
      .sort((a, b) => a - b);
  }
  if (seasonNumbers.length === 0) {
    seasonNumbers = Array.from({ length: 30 }, (_, i) => i + 1);
  }

  const links: EpisodeLink[] = [];

  for (const season of seasonNumbers) {
    let episodes: ReelbyEpisode[] = [];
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
      (a, b) => (a.number ?? 0) - (b.number ?? 0),
    );
    for (const ep of sorted) {
      const epNum =
        typeof ep.number === "number" && ep.number > 0 ? ep.number : null;
      if (!epNum) continue;
      const epTitle = (ep.title || `Episode ${epNum}`).trim();
      links.push({
        title: `S${season} E${epNum} — ${epTitle}`,
        link: episodeStreamLink(id, season, epNum),
        description: (ep.overview || "").trim(),
        image: ep.still || "",
      });
    }
  }

  if (links.length === 0) {
    throw new Error(`Reelby: no episodes found for series ${id}`);
  }
  return links;
};
