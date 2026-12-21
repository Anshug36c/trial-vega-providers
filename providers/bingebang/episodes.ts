import { EpisodeLink, ProviderContext } from "../types";
import {
  apiGet,
  episodeQueryLink,
  episodeStreamLink,
  resolveTmdbId,
  tmdbImage,
} from "./shared";

// BingeBang episode listing via the site API (verified live
// 2026-12-21): detail seasons + /tv/{id}/season/{n}, keyed by
// internal ids. The TMDB id is resolved once from the show
// title+year for stream links. Season 0 (Specials) is skipped.
// Rows are emitted season by season, ascending; each link is
// an opaque stream.ts link.

interface TmdbSeasonSummary {
  season_number?: number;
  episode_count?: number;
}

interface TmdbTvDetail {
  name?: string;
  year?: number;
  first_air_date?: string;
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
  const m = url.match(/^bingebang:menu:(\d+)$/);
  if (!m) {
    throw new Error(`BingeBang: unrecognized episodes link "${url}"`);
  }
  const id = m[1];

  const detail = await apiGet<TmdbTvDetail>(providerContext, undefined, `tv/${id}`);
  const seasonNumbers = (Array.isArray(detail?.seasons) ? detail.seasons : [])
    .map((s) => s?.season_number)
    .filter((n): n is number => typeof n === "number" && Number.isFinite(n) && n > 0)
    .sort((a, b) => a - b);

  if (seasonNumbers.length === 0) {
    throw new Error(`BingeBang: no seasons found for series ${id}`);
  }

  const showTitle = (detail?.name || "").trim();
  const showYear = detail?.year
    ? String(detail.year)
    : (detail?.first_air_date?.match(/\d{4}/)?.[0] || "");
  const resolved = showTitle
    ? await resolveTmdbId(
        providerContext,
        undefined,
        "tv",
        showTitle,
        showYear,
      ).catch(() => null)
    : null;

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
        link: resolved?.tmdbId
          ? episodeStreamLink(resolved.tmdbId, season, epNum)
          : episodeQueryLink(showTitle, showYear, season, epNum),
        description: (ep.overview || "").trim(),
        image: tmdbImage(ep.still_path, "w300"),
      });
    }
  }

  if (links.length === 0) {
    throw new Error(`BingeBang: no episodes found for series ${id}`);
  }
  return links;
}
