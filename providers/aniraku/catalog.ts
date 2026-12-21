// AniRaku — home-screen catalog rows.
//
// The `filter` strings are opaque keys understood by posts.ts, which maps
// each key to an AniList GraphQL `Page` query (the same metadata source
// aniraku.tech uses, via its graphql.aniraku.tech mirror with an
// official-AniList fallback).
export const catalog = [
  { title: "Trending Anime", filter: "/aniraku/trending" },
  { title: "Popular Anime", filter: "/aniraku/popular" },
  { title: "Top Rated", filter: "/aniraku/top-rated" },
  { title: "Top Airing", filter: "/aniraku/top-airing" },
  { title: "Recently Aired Episodes", filter: "/aniraku/recent" },
  { title: "Movies", filter: "/aniraku/movies" },
];

// AniList canonical genre names (genre_in filters), keyed by slug.
export const genres = [
  { title: "Action", filter: "/aniraku/genre/action" },
  { title: "Adventure", filter: "/aniraku/genre/adventure" },
  { title: "Comedy", filter: "/aniraku/genre/comedy" },
  { title: "Drama", filter: "/aniraku/genre/drama" },
  { title: "Fantasy", filter: "/aniraku/genre/fantasy" },
  { title: "Horror", filter: "/aniraku/genre/horror" },
  { title: "Mecha", filter: "/aniraku/genre/mecha" },
  { title: "Mystery", filter: "/aniraku/genre/mystery" },
  { title: "Romance", filter: "/aniraku/genre/romance" },
  { title: "Sci-Fi", filter: "/aniraku/genre/sci-fi" },
  { title: "Slice of Life", filter: "/aniraku/genre/slice-of-life" },
  { title: "Supernatural", filter: "/aniraku/genre/supernatural" },
];
