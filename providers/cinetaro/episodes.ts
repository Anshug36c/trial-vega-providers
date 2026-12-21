import { EpisodeLink, ProviderContext } from "../types";
import { episodeStreamLink, tmdbGet, tmdbImage } from "./shared";

// Cinetaro episode listing (verified live 2026-12-21):
// The SSR watch page /watch/{id}?tv&s={n}&ep=1 lists
// season links (/watch/{id}?s={n}&ep=1, class
// os-item) and episode anchors (class ep-item,
// data-number, data-id="{id}-{season}-{episode}",
// episode name in .ep-name[data-title]). Stills/
// overviews are merged best-effort from TMDB-direct
// season data. Each link is an opaque stream.ts
// link: cinetaro:tv:{id}:{season}:{episode}.

const USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";

interface TmdbEpisodeLite {
  episode_number?: number;
  still_path?: string | null;
  overview?: string;
}

interface TmdbSeasonLite {
  episodes?: TmdbEpisodeLite[];
}

async function fetchWatchPage(id: string, season: number): Promise<string> {
  const url = `https://cinetaro.mov/watch/${id}?tv&s=${season}&ep=1`;
  const res = await fetch(url, {
    headers: { "User-Agent": USER_AGENT, Referer: "https://cinetaro.mov/" },
  });
  if (!res.ok) {
    throw new Error(`Cinetaro: HTTP ${res.status} for ${url}`);
  }
  return res.text();
}

export const getEpisodes = async function ({
  url,
  providerContext,
}: {
  url: string;
  providerContext: ProviderContext;
}): Promise<EpisodeLink[]> {
  const m = url.match(/^cinetaro:menu:(\d+)$/);
  if (!m) {
    throw new Error(`Cinetaro: unrecognized episodes link "${url}"`);
  }
  const id = m[1];

  const firstPage = await fetchWatchPage(id, 1);
  const seasonSet = new Set<number>([1]);
  for (const sm of firstPage.matchAll(/\/watch\/\d+\?s=(\d+)&ep=1/g)) {
    const n = Number(sm[1]);
    if (Number.isFinite(n) && n > 0) seasonSet.add(n);
  }
  const seasonNumbers = Array.from(seasonSet).sort((a, b) => a - b);

  const links: EpisodeLink[] = [];

  for (const season of seasonNumbers) {
    const html = season === 1 ? firstPage : await fetchWatchPage(id, season);

    // TMDB stills/overviews (best-effort).
    const tmdbEpisodes = new Map<number, TmdbEpisodeLite>();
    try {
      const seasonData = await tmdbGet<TmdbSeasonLite>(
        providerContext,
        undefined,
        `tv/${id}/season/${season}`,
      );
      for (const ep of seasonData?.episodes ?? []) {
        if (typeof ep?.episode_number === "number") {
          tmdbEpisodes.set(ep.episode_number, ep);
        }
      }
    } catch {
      // stills are optional
    }

    for (const em of html.matchAll(/data-id="(\d+)-(\d+)-(\d+)"/g)) {
      const eSeason = Number(em[2]);
      const eEpisode = Number(em[3]);
      if (eSeason !== season || !Number.isFinite(eEpisode) || eEpisode <= 0) {
        continue;
      }
      const window = html.slice(em.index, em.index + 700);
      const titleMatch = window.match(/data-title="([^"]*)"/);
      const epName = (titleMatch?.[1] || `Episode ${eEpisode}`).trim();
      const tmdbEp = tmdbEpisodes.get(eEpisode);
      links.push({
        title: `S${season} E${eEpisode} \u2014 ${epName}`,
        link: episodeStreamLink(id, season, eEpisode),
        description: (tmdbEp?.overview || "").trim(),
        image: tmdbImage(tmdbEp?.still_path, "w300"),
      });
    }
  }

  if (links.length === 0) {
    throw new Error(`Cinetaro: no episodes found for series ${id}`);
  }
  return links;
};
