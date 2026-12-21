import { Post, ProviderContext } from "../types";
import { VumetoItem, apiGet, detailLink, getApiBase } from "./shared";

// Vumeto home rows + genre shelves + search (verified live 2026-12-21):
//   GET /api/trending?type=all&window=week     -> {items}  (11 items)
//   GET /api/home                              -> {items}  (45 curated)
//   GET /api/search?q={query}                  -> {items}
//   GET /catalog.json                          -> [items]  (48 seed items)
//
// The pools are small fixed sets (no pagination params), so rows are
// fixed-size curated shelves — mirroring the site — and pages beyond
// the first repeat the home pool in rotated order so the UI can page.
//
// Daily News/Talk/Reality titles are filtered out: their episodes
// return no sources from every Vumeto player provider.

interface ItemsResponse {
  items?: VumetoItem[];
}

interface CatalogItem extends VumetoItem {
  genres?: string[];
}

const EXCLUDED_GENRES = ["News", "Talk", "Reality"];

function toPost(item: CatalogItem): Post | null {
  if (!item || typeof item.id !== "number" || !Number.isFinite(item.id)) {
    return null;
  }
  const title = (item.title || "").trim();
  if (!title) return null;
  const link = detailLink(item);
  if (!link) return null;
  const genres = Array.isArray(item.genres) ? item.genres : [];
  if (genres.some((g) => EXCLUDED_GENRES.includes(g))) return null;
  const image = typeof item.poster === "string" ? item.poster : "";
  return { title, link, image };
}

function toPosts(items: CatalogItem[] | undefined): Post[] {
  if (!Array.isArray(items)) return [];
  const seen = new Set<string>();
  const posts: Post[] = [];
  for (const item of items) {
    const post = toPost(item);
    if (!post || seen.has(post.link)) continue;
    seen.add(post.link);
    posts.push(post);
  }
  return posts;
}

async function homePool(
  providerContext: ProviderContext,
  signal: AbortSignal | undefined,
): Promise<CatalogItem[]> {
  const data = await apiGet<ItemsResponse>(providerContext, signal, "home");
  return Array.isArray(data?.items) ? data.items : [];
}

async function seedCatalog(
  providerContext: ProviderContext,
  signal: AbortSignal | undefined,
): Promise<CatalogItem[]> {
  const base = await getApiBase(providerContext);
  const { data } = await providerContext.axios.get<CatalogItem[]>(
    `${base}/catalog.json`,
    {
      headers: {
        ...providerContext.commonHeaders,
        Accept: "application/json",
      },
      signal,
      timeout: 30000,
    },
  );
  return Array.isArray(data) ? data : [];
}

// Merge two pools, home pool first (curated order), de-duped by id+kind.
function mergePools(a: CatalogItem[], b: CatalogItem[]): CatalogItem[] {
  const seen = new Set<string>();
  const out: CatalogItem[] = [];
  for (const item of [...a, ...b]) {
    const key = `${item.kind ?? ""}:${item.id}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(item);
  }
  return out;
}

// Rotate a pool by page so paging yields fresh-looking shelves without
// a paged backend. Page 1 is the original order.
function pagedSlice<T>(arr: T[], page: number, size: number): T[] {
  if (arr.length === 0) return [];
  const p = Math.max(1, page);
  const offset = ((p - 1) * size) % arr.length;
  const rotated = [...arr.slice(offset), ...arr.slice(0, offset)];
  return rotated.slice(0, Math.min(size, arr.length));
}

export const getPosts = async function ({
  filter,
  page,
  providerValue,
  signal,
  providerContext,
}: {
  filter: string;
  page: number;
  providerValue: string;
  signal: AbortSignal;
  providerContext: ProviderContext;
}): Promise<Post[]> {
  const segments = filter.split("/").filter(Boolean);
  const section = decodeURIComponent(segments[segments.length - 1] ?? "");
  const isGenreFilter = segments[segments.length - 2] === "genre";

  if (isGenreFilter) {
    // Genre shelf names are the API's genre strings. The TV-shaped
    // names ("Action & Adventure", "Sci-Fi & Fantasy") contain spaces
    // and "&"; both pools carry them, and a shelf may use either the
    // movie or the TV spelling — match either.
    const genreAliases: Record<string, string[]> = {
      Action: ["Action", "Action & Adventure"],
      Adventure: ["Adventure", "Action & Adventure"],
      Fantasy: ["Fantasy", "Sci-Fi & Fantasy"],
      "Science Fiction": ["Science Fiction", "Sci-Fi & Fantasy"],
    };
    const names =
      genreAliases[section] ??
      genreAliases[section[0].toUpperCase() + section.slice(1)] ??
      [section];
    const [home, seed] = await Promise.all([
      homePool(providerContext, signal),
      seedCatalog(providerContext, signal).catch(() => [] as CatalogItem[]),
    ]);
    const pool = mergePools(home, seed).filter((item) =>
      Array.isArray(item.genres)
        ? item.genres.some((g) => names.includes(g))
        : false,
    );
    return toPosts(pagedSlice(pool, page, 20));
  }

  switch (section) {
    case "trending": {
      if (page > 2) return [];
      const data = await apiGet<ItemsResponse>(
        providerContext,
        signal,
        "trending",
        { type: "all", window: "week" },
      );
      return toPosts(data?.items);
    }
    case "spotlight": {
      const pool = await homePool(providerContext, signal);
      // Hero spotlight ids [[movie,1003596],[tv,209867],...] — resolve
      // against the pool by id+type preference, first 6.
      return toPosts(pagedSlice(pool, page, 6));
    }
    case "popular-movies": {
      const pool = await homePool(providerContext, signal);
      return toPosts(
        pagedSlice(
          pool.filter((i) => i.type === "movie"),
          page,
          20,
        ),
      );
    }
    case "marvel": {
      const MARVEL_IDS = new Set([
        299534, 299536, 1726, 634649, 118340, 100402, 284053, 271110,
      ]);
      const pool = await homePool(providerContext, signal);
      return toPosts(pool.filter((i) => i.id !== undefined && MARVEL_IDS.has(i.id)));
    }
    case "anime": {
      const pool = await homePool(providerContext, signal);
      return toPosts(
        pagedSlice(
          pool.filter((i) => i.kind === "anime"),
          page,
          20,
        ),
      );
    }
    case "series": {
      const pool = await homePool(providerContext, signal);
      return toPosts(
        pagedSlice(
          pool.filter((i) => i.kind === "series"),
          page,
          20,
        ),
      );
    }
    case "top-picks": {
      const pool = await homePool(providerContext, signal);
      return toPosts(pool.slice(-6));
    }
    default:
      return [];
  }
};

export const getSearchPosts = async function ({
  searchQuery,
  page,
  providerValue,
  signal,
  providerContext,
}: {
  searchQuery: string;
  page: number;
  providerValue: string;
  signal: AbortSignal;
  providerContext: ProviderContext;
}): Promise<Post[]> {
  const data = await apiGet<ItemsResponse>(providerContext, signal, "search", {
    q: searchQuery,
  });
  return toPosts(data?.items).filter((post) => post.image !== "");
};
