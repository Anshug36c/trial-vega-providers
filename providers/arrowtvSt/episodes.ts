import { EpisodeLink, ProviderContext } from "../types";
import {
  episodeStreamLink,
  extractDetail,
  getApiBase,
  tmdbImage,
} from "./shared";

// ArrowTV episode listing:
//   1. Fetch the series detail page (/tv/{id}) and read its embedded
//      `seasons` array (season_number + episode_count for every season).
//   2. For each season, call GET /api/tv-episodes?id={id}&season={n}
//      -> { episodes: [{episode_number, name, still_path, runtime,
//      overview, air_date?}] }  (verified live).
//
// Rows are emitted season by season, ascending. Each episode link is an
// opaque stream.ts link: arrowtv:tv:{id}:{season}:{episode}.

interface ApiEpisode {
  episode_number?: number;
  name?: string;
  still_path?: string | null;
  runtime?: number | null;
  overview?: string;
  air_date?: string;
}

export const getEpisodes = async function ({
  url,
  providerContext,
}: {
  url: string;
  providerContext: ProviderContext;
}): Promise<EpisodeLink[]> {
  const m = url.match(/^arrowtvst:menu:(\d+)$/);
  if (!m) {
    throw new Error(`ArrowTV: unrecognized episodes link "${url}"`);
  }
  const id = m[1];
  const base = await getApiBase(providerContext);

  const { data: pageData } = await providerContext.axios.get<string>(
    `${base}/tv/${id}`,
    {
      headers: {
        ...providerContext.commonHeaders,
        Referer: `${base}/`,
      },
      responseType: "text",
      timeout: 30000,
    },
  );
  const detail = extractDetail(
    typeof pageData === "string" ? pageData : String(pageData ?? ""),
  );
  const seasons = detail?.t?.seasons ?? [];
  const seasonNumbers = seasons
    .map((s) => s?.season_number)
    .filter((n): n is number => typeof n === "number" && Number.isFinite(n) && n > 0)
    .sort((a, b) => a - b);

  if (seasonNumbers.length === 0) {
    throw new Error(`ArrowTV: no seasons found for series ${id}`);
  }

  const links: EpisodeLink[] = [];

  for (const season of seasonNumbers) {
    let episodes: ApiEpisode[] = [];
    try {
      const { data } = await providerContext.axios.get<{ episodes?: ApiEpisode[] }>(
        `${base}/api/tv-episodes?id=${encodeURIComponent(id)}&season=${season}`,
        {
          headers: {
            ...providerContext.commonHeaders,
            Referer: `${base}/tv/${id}`,
            Accept: "application/json",
          },
          timeout: 30000,
        },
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
    throw new Error(`ArrowTV: no episodes found for series ${id}`);
  }
  return links;
};
