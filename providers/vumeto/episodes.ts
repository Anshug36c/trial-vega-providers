import { EpisodeLink, ProviderContext } from "../types";
import {
  animeEpisodeStreamLink,
  apiGet,
  episodeStreamLink,
} from "./shared";

// Vumeto episode listing (verified live 2026-12-21):
//   GET /api/title?id={id}&type=tv     -> item.seasons[{number,name,count}]
//   GET /api/season?id={id}&season={n} -> {episodes:[{number,title,overview,image,runtime,airDate}]}
// Anime series use the anime link shape (AniEmbed-backed streams).
// Season 0 (Specials) is skipped, matching the other providers.
// The season list comes from /api/title; if it is empty we fall back
// to season 1 only.

interface TitleSeasonSummary {
  number?: number;
  name?: string;
  count?: number;
}

interface TitleItemLite {
  kind?: string;
  seasons?: TitleSeasonSummary[];
}

interface TitleResponseLite {
  item?: TitleItemLite;
}

interface ApiEpisode {
  number?: number;
  title?: string;
  overview?: string;
  image?: string;
}

interface SeasonResponse {
  episodes?: ApiEpisode[];
}

export const getEpisodes = async function ({
  url,
  providerContext,
}: {
  url: string;
  providerContext: ProviderContext;
}): Promise<EpisodeLink[]> {
  const m = url.match(/^vumeto:menu:(\d+)$/);
  if (!m) {
    throw new Error(`Vumeto: unrecognized episodes link "${url}"`);
  }
  const id = m[1];

  const detail = await apiGet<TitleResponseLite>(providerContext, undefined, "title", {
    id,
    type: "tv",
  });
  const item = detail?.item;
  const isAnime = item?.kind === "anime";

  let seasonNumbers = (Array.isArray(item?.seasons) ? item.seasons : [])
    .map((s) => s?.number)
    .filter((n): n is number => typeof n === "number" && Number.isFinite(n) && n > 0)
    .sort((a, b) => a - b);
  if (seasonNumbers.length === 0) seasonNumbers = [1];

  const links: EpisodeLink[] = [];

  for (const season of seasonNumbers) {
    let episodes: ApiEpisode[] = [];
    try {
      const data = await apiGet<SeasonResponse>(
        providerContext,
        undefined,
        "season",
        { id, season: String(season) },
      );
      if (Array.isArray(data?.episodes)) episodes = data.episodes;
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
        link: isAnime
          ? animeEpisodeStreamLink(id, season, epNum)
          : episodeStreamLink(id, season, epNum),
        description: (ep.overview || "").trim(),
        image: typeof ep.image === "string" ? ep.image : "",
      });
    }
  }

  if (links.length === 0) {
    throw new Error(`Vumeto: no episodes found for series ${id}`);
  }
  return links;
}
