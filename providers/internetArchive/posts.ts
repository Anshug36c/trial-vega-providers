import { Post, ProviderContext } from "../types";

// Internet Archive provider — posts.ts
// Uses the IA AdvancedSearch JSON API:
//   https://archive.org/advancedsearch.php?q=...&fl[]=identifier&fl[]=title
//     &rows=30&page=N&output=json&sort[]=downloads+desc
// Posters come from https://archive.org/services/img/{identifier}
// Post links are https://archive.org/details/{identifier} pages;
// meta.ts extracts the identifier back out of that URL.

const DEFAULT_BASE_URL = "https://archive.org";
const ROWS = 30;

interface IaQuery {
  q: string;
  sort?: string;
}

// Catalog/genre filters (see catalog.ts) -> AdvancedSearch query + sort.
const FILTERS: Record<string, IaQuery> = {
  "/ia/featured": {
    q: "mediatype:movies AND collection:feature_films",
    sort: "downloads desc",
  },
  "/ia/most-downloaded": {
    // NOT title:Publicvideos drops bulk-upload "batch" items that
    // otherwise dominate the downloads ranking.
    q: "mediatype:movies AND collection:moviesandfilms AND NOT title:Publicvideos",
    sort: "downloads desc",
  },
  "/ia/animation": {
    q: "mediatype:movies AND collection:animationandcartoons",
    sort: "downloads desc",
  },
  "/ia/prelinger": {
    q: "mediatype:movies AND collection:prelinger",
    sort: "downloads desc",
  },
  "/ia/recent": {
    q: "mediatype:movies AND collection:feature_films",
    sort: "date desc",
  },
  "/ia/genre/action": {
    q: "mediatype:movies AND collection:feature_films AND subject:action",
    sort: "downloads desc",
  },
  "/ia/genre/comedy": {
    q: "mediatype:movies AND collection:feature_films AND subject:comedy",
    sort: "downloads desc",
  },
  "/ia/genre/drama": {
    q: "mediatype:movies AND collection:feature_films AND subject:drama",
    sort: "downloads desc",
  },
  "/ia/genre/horror": {
    q: "mediatype:movies AND collection:feature_films AND subject:horror",
    sort: "downloads desc",
  },
  "/ia/genre/crime": {
    q: "mediatype:movies AND collection:feature_films AND subject:crime",
    sort: "downloads desc",
  },
  "/ia/genre/mystery": {
    q: "mediatype:movies AND collection:feature_films AND subject:mystery",
    sort: "downloads desc",
  },
  "/ia/genre/romance": {
    q: "mediatype:movies AND collection:feature_films AND subject:romance",
    sort: "downloads desc",
  },
  "/ia/genre/science-fiction": {
    q: 'mediatype:movies AND collection:feature_films AND subject:"science fiction"',
    sort: "downloads desc",
  },
  "/ia/genre/war": {
    q: "mediatype:movies AND collection:feature_films AND subject:war",
    sort: "downloads desc",
  },
  "/ia/genre/western": {
    q: "mediatype:movies AND collection:feature_films AND subject:western",
    sort: "downloads desc",
  },
  "/ia/genre/documentary": {
    q: "mediatype:movies AND (collection:prelinger OR collection:feature_films) AND subject:documentary",
    sort: "downloads desc",
  },
};

async function getBaseUrl(providerContext: ProviderContext): Promise<string> {
  try {
    const override = await providerContext.kvStore?.get<string>(
      "baseUrlOverride",
    );
    const trimmed = (override || "").trim().replace(/\/+$/, "");
    if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
      return trimmed;
    }
  } catch (_e) {
    // kvStore is unavailable in the CLI test context — use the default.
  }
  return DEFAULT_BASE_URL;
}

function humanizeIdentifier(identifier: string): string {
  return identifier
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

interface IaDoc {
  // IA AdvancedSearch occasionally returns these as arrays
  // (e.g. an item with multiple titles) — handled by toScalarString.
  identifier?: string | string[];
  title?: string | string[];
}

function toScalarString(value: string | string[] | undefined): string {
  if (Array.isArray(value)) return value.length > 0 ? String(value[0]) : "";
  if (value === undefined || value === null) return "";
  return String(value);
}

async function searchIa(
  providerContext: ProviderContext,
  signal: AbortSignal | undefined,
  query: IaQuery,
  page: number,
): Promise<Post[]> {
  const base = await getBaseUrl(providerContext);
  // Build the query string manually: repeating `fl[]=` parameters and a
  // literal `sort[]=` are serialized inconsistently by axios across
  // runtimes, while an explicit URL string works everywhere.
  let url =
    `${base}/advancedsearch.php` +
    `?q=${encodeURIComponent(query.q)}` +
    `&fl%5B%5D=identifier&fl%5B%5D=title` +
    `&rows=${ROWS}&page=${Math.max(1, page || 1)}&output=json`;
  if (query.sort) {
    url += `&sort%5B%5D=${encodeURIComponent(query.sort)}`;
  }

  const res = await providerContext.axios.get(url, {
    signal,
    headers: providerContext.commonHeaders,
  });
  const raw = res?.data;
  const data = typeof raw === "string" ? JSON.parse(raw) : raw;
  const docs: IaDoc[] = data?.response?.docs || [];

  const posts: Post[] = [];
  for (const doc of docs) {
    const identifier = toScalarString(doc.identifier).trim();
    if (!identifier) continue;
    const title = toScalarString(doc.title).trim() || humanizeIdentifier(identifier);
    posts.push({
      title,
      link: `${base}/details/${encodeURIComponent(identifier)}`,
      image: `${base}/services/img/${encodeURIComponent(identifier)}`,
    });
  }
  return posts;
}

export const getPosts = async function ({
  filter,
  page,
  signal,
  providerContext,
}: {
  filter: string;
  page: number;
  providerValue: string;
  signal: AbortSignal;
  providerContext: ProviderContext;
}): Promise<Post[]> {
  const query = FILTERS[filter] || FILTERS["/ia/featured"];
  return searchIa(providerContext, signal, query, page);
};

export const getSearchPosts = async function ({
  searchQuery,
  page,
  signal,
  providerContext,
}: {
  searchQuery: string;
  page: number;
  providerValue: string;
  signal: AbortSignal;
  providerContext: ProviderContext;
}): Promise<Post[]> {
  // Strip characters that have special meaning in IA's search syntax
  // (Solr/Lucene), keeping letters (including non-ASCII), numbers and spaces.
  const terms = (searchQuery || "")
    .replace(/[~^"()[\]{}:+*!|&;\\/?<>'`-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!terms) return [];

  const currentPage = Math.max(1, page || 1);

  // 1) Title search first — far fewer false positives than a free-text
  //    search (e.g. "night of the living dead" free-text surfaces
  //    unrelated popular uploads whose descriptions mention the words).
  const byTitle = await searchIa(
    providerContext,
    signal,
    {
      q: `mediatype:movies AND title:(${terms})`,
      sort: "downloads desc",
    },
    currentPage,
  );
  if (byTitle.length > 0 || currentPage > 1) {
    return byTitle;
  }

  // 2) Fall back to a free-text search across all fields.
  return searchIa(
    providerContext,
    signal,
    {
      q: `mediatype:movies AND (${terms})`,
      sort: "downloads desc",
    },
    currentPage,
  );
};
