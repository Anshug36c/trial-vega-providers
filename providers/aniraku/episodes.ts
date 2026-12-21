import { EpisodeLink, ProviderContext } from "../types";

// AniRaku provider — episodes.ts
// Episode metadata (titles, thumbnails, descriptions) comes from the
// AniRaku backend: GET {apiBase}/api/v1/anime/{id}/episodes
// (AniZip + TMDB merge on their side). Each episode link encodes
// everything stream.ts needs: aniraku:{id}:{episode}:{lang}:{malId}

const DEFAULT_API_BASE = "https://api.aniraku.tech";

async function getSetting<T>(
  providerContext: ProviderContext,
  key: string,
  fallback: T,
): Promise<T> {
  try {
    const value = await providerContext.kvStore?.get<T>(key);
    return value === undefined || value === null || value === ""
      ? fallback
      : value;
  } catch (_e) {
    return fallback;
  }
}

async function getApiBase(providerContext: ProviderContext): Promise<string> {
  const override = await getSetting<string>(
    providerContext,
    "apiBaseUrl",
    "",
  );
  const trimmed = override.trim().replace(/\/+$/, "");
  return trimmed.startsWith("http://") || trimmed.startsWith("https://")
    ? trimmed
    : DEFAULT_API_BASE;
}

function parseEpisodesLink(url: string): { id: number; malId: number } {
  const raw = (url || "").trim();
  const internal = raw.match(/^aniraku:(\d+)(?::(\d+))?/);
  if (internal) {
    return {
      id: parseInt(internal[1], 10),
      malId: internal[2] ? parseInt(internal[2], 10) : 0,
    };
  }
  const pathMatch = raw.match(/\/(?:info|watch)\/(\d+)/);
  if (pathMatch) return { id: parseInt(pathMatch[1], 10), malId: 0 };
  if (/^\d+$/.test(raw)) return { id: parseInt(raw, 10), malId: 0 };
  return { id: 0, malId: 0 };
}

export const getEpisodes = async function ({
  url,
  providerContext,
}: {
  url: string;
  providerContext: ProviderContext;
}): Promise<EpisodeLink[]> {
  const { id, malId } = parseEpisodesLink(url);
  if (!id) {
    throw new Error(`AniRaku: could not determine AniList id from link: ${url}`);
  }

  const base = await getApiBase(providerContext);
  const langSetting = await getSetting<string>(
    providerContext,
    "preferredLang",
    "sub",
  );
  const lang = langSetting === "dub" ? "dub" : "sub";

  const res = await providerContext.axios.get(
    `${base}/api/v1/anime/${id}/episodes`,
    {
      headers: providerContext.commonHeaders,
      timeout: 30000,
    },
  );
  const raw = res?.data;
  const data = typeof raw === "string" ? JSON.parse(raw) : raw;
  const list: any[] = Array.isArray(data?.episodes) ? data.episodes : [];
  if (list.length === 0) {
    throw new Error(`AniRaku: no episodes found for AniList id: ${id}`);
  }

  const byNumber = new Map<number, any>();
  for (const ep of list) {
    const number = Number(ep?.number);
    if (!Number.isFinite(number) || number <= 0) continue;
    if (!byNumber.has(number)) byNumber.set(number, ep);
  }

  return Array.from(byNumber.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([number, ep]) => {
      const epTitle = String(ep?.title || "").trim();
      return {
        title: epTitle ? `${number} - ${epTitle}` : `Episode ${number}`,
        link: `aniraku:${id}:${number}:${lang}:${malId || 0}`,
        ...(ep?.description
          ? { description: String(ep.description) }
          : {}),
        ...(ep?.thumbnail ? { image: String(ep.thumbnail) } : {}),
      };
    });
};
