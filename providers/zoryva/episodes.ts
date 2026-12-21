import { EpisodeLink, ProviderContext } from "../types";
import { episodeStreamLink, apiGet } from "./shared";

// Zoryva episode listing (verified live 2026-12-21):
// GET detail?type=tv&id={id} embeds episodes in
// each seasons[] entry ({seasonNumber, episodes:
// [{episodeNumber,name,overview,still...}]}).
// Rows are emitted season by season, ascending;
// each link is an opaque stream.ts link:
// zoryva:tv:{id}:{season}:{episode}.

interface ZoryvaEpisode {
  episodeNumber?: number;
  number?: number;
  episode?: number;
  name?: string;
  title?: string;
  overview?: string;
  stillPath?: string;
  stillUrl?: string;
  image?: string;
  posterPath?: string;
}

interface ZoryvaSeason {
  seasonNumber?: number;
  episodes?: ZoryvaEpisode[];
}

interface ZoryvaTvDetail {
  seasons?: ZoryvaSeason[];
  numberOfSeasons?: number;
}

export const getEpisodes = async function ({
  url,
  providerContext,
}: {
  url: string;
  providerContext: ProviderContext;
}): Promise<EpisodeLink[]> {
  const m = url.match(/^zoryva:menu:(\d+)$/);
  if (!m) {
    throw new Error(`Zoryva: unrecognized episodes link "${url}"`);
  }
  const id = m[1];

  const detail = await apiGet<ZoryvaTvDetail>(
    providerContext,
    undefined,
    "detail",
    { type: "tv", id: String(id) },
  );
  const seasons = (Array.isArray(detail?.seasons) ? detail.seasons : [])
    .filter(
      (s) => typeof s?.seasonNumber === "number" && s.seasonNumber > 0,
    )
    .sort((a, b) => (a.seasonNumber ?? 0) - (b.seasonNumber ?? 0));

  const links: EpisodeLink[] = [];
  for (const season of seasons) {
    const seasonNum = season.seasonNumber as number;
    const episodes = Array.isArray(season.episodes) ? season.episodes : [];
    const sorted = [...episodes].sort(
      (a, b) =>
        (a.episodeNumber ?? a.number ?? a.episode ?? 0) -
        (b.episodeNumber ?? b.number ?? b.episode ?? 0),
    );
    sorted.forEach((ep, idx) => {
      const epNum =
        typeof ep.episodeNumber === "number" && ep.episodeNumber > 0
          ? ep.episodeNumber
          : typeof ep.number === "number" && ep.number > 0
            ? ep.number
            : typeof ep.episode === "number" && ep.episode > 0
              ? ep.episode
              : idx + 1;
      const epTitle = (ep.name || ep.title || `Episode ${epNum}`).trim();
      links.push({
        title: `S${seasonNum} E${epNum} \u2014 ${epTitle}`,
        link: episodeStreamLink(id, seasonNum, epNum),
        description: (ep.overview || "").trim(),
        image: ep.stillPath || ep.stillUrl || ep.image || ep.posterPath || "",
      });
    });
  }

  if (links.length === 0) {
    throw new Error(`Zoryva: no episodes found for series ${id}`);
  }
  return links;
};
