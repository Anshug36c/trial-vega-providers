import { EpisodeLink, ProviderContext } from "../types";
import {
  episodeStreamLink,
  fetchFlightText,
  getSiteBase,
} from "./shared";

// SnugTV episode listing (verified live 2026-12-21)
// from SSR flight payloads: the /tv/{id} page embeds a
// season switcher ({"value":n,...,"href":"/tv/{id}/season/{n}"})
// and the Season 1 episode shelf; each
// /tv/{id}/season/{n} page embeds that season's shelf
// ("Season {n} episodes") with cards carrying href
// /watch/tv/{id}/{s}/{e}, aria-label "Play episode
// {e}: {title}", still image and synopsis. Season 0
// is not linked by the switcher and is skipped.
// Each link is an opaque stream.ts link:
// snug:tv:{id}:{season}:{episode}.

interface ShelfEpisode {
  number: number;
  title: string;
  synopsis: string;
  still: string;
}

function parseShelf(flight: string, season: number): ShelfEpisode[] {
  const labelAt = flight.indexOf(`Season ${season} episodes`);
  const scope = labelAt >= 0 ? flight.slice(labelAt) : flight;
  const cardRe =
    /"href":"\/watch\/tv\/\d+\/(\d+)\/(\d+)","className":"[^"]*_card","aria-label":"Play episode \d+: ([^"]*)"/g;
  const matches = [...scope.matchAll(cardRe)];
  const episodes: ShelfEpisode[] = [];
  for (let i = 0; i < matches.length; i++) {
    const m = matches[i];
    const epSeason = Number(m[1]);
    const epNum = Number(m[2]);
    if (epSeason !== season || !Number.isFinite(epNum) || epNum <= 0) continue;
    const segStart = m.index ?? 0;
    const segEnd = matches[i + 1]?.index ?? scope.length;
    const seg = scope.slice(segStart, segEnd);
    const img = seg.match(/"src":"([^"]+)"/)?.[1] ?? "";
    const synMatch = seg.match(/_synopsis","children":"((?:\\.|[^"\\])*)"/);
    let synopsis = "";
    if (synMatch) {
      try {
        synopsis = JSON.parse(`"${synMatch[1]}"`) as string;
      } catch {
        synopsis = synMatch[1];
      }
    }
    episodes.push({
      number: epNum,
      title: (m[3] || "").trim(),
      synopsis: (synopsis || "").trim(),
      still: img,
    });
  }
  return episodes.sort((a, b) => a.number - b.number);
}

export const getEpisodes = async function ({
  url,
  providerContext,
}: {
  url: string;
  providerContext: ProviderContext;
}): Promise<EpisodeLink[]> {
  const m = url.match(/^snug:menu:(\d+)$/);
  if (!m) {
    throw new Error(`SnugTV: unrecognized episodes link "${url}"`);
  }
  const id = m[1];
  const base = await getSiteBase(providerContext);

  const baseFlight = await fetchFlightText(
    providerContext,
    undefined,
    `${base}/tv/${id}`,
  );
  const seasonSet = new Set<number>([1]);
  for (const sm of baseFlight.matchAll(
    new RegExp(`"href":"/tv/${id}/season/(\\d+)"`, "g"),
  )) {
    const n = Number(sm[1]);
    if (Number.isFinite(n) && n > 0) seasonSet.add(n);
  }
  const seasonNumbers = [...seasonSet].sort((a, b) => a - b);

  if (seasonNumbers.length === 0) {
    throw new Error(`SnugTV: no seasons found for series ${id}`);
  }

  const links: EpisodeLink[] = [];

  for (const season of seasonNumbers) {
    let episodes: ShelfEpisode[] = [];
    if (season === 1) {
      episodes = parseShelf(baseFlight, 1);
    }
    if (episodes.length === 0) {
      try {
        const flight = await fetchFlightText(
          providerContext,
          undefined,
          `${base}/tv/${id}/season/${season}`,
        );
        episodes = parseShelf(flight, season);
      } catch {
        episodes = [];
      }
    }
    for (const ep of episodes) {
      links.push({
        title: `S${season} E${ep.number} — ${ep.title || `Episode ${ep.number}`}`,
        link: episodeStreamLink(id, season, ep.number),
        description: ep.synopsis,
        image: ep.still,
      });
    }
  }

  if (links.length === 0) {
    throw new Error(`SnugTV: no episodes found for series ${id}`);
  }
  return links;
};
