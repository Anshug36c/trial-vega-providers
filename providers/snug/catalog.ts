// SnugTV — home-screen catalog rows.
//
// The `filter` strings are opaque keys understood by posts.ts,
// which maps each key onto TMDB-direct shelves (verified
// live 2026-12-21; the site's own SSR search pages mirror
// TMDB discover params).

export const catalog = [
  { title: "Trending Movies", filter: "/snug/trending-movies" },
  { title: "Popular Movies", filter: "/snug/popular-movies" },
  { title: "Top Rated Movies", filter: "/snug/toprated-movies" },
  { title: "New Movies", filter: "/snug/new-movies" },
  { title: "Trending TV Shows", filter: "/snug/trending-tv" },
  { title: "Popular TV Shows", filter: "/snug/popular-tv" },
  { title: "Top Rated TV Shows", filter: "/snug/toprated-tv" },
  { title: "Anime", filter: "/snug/anime" },
];

// Genre shelves (TMDB genre IDs per type; slug -> [movie, tv]).
export const genres = [
  { title: "Action", filter: "/snug/genre/action" },
  { title: "Adventure", filter: "/snug/genre/adventure" },
  { title: "Animation", filter: "/snug/genre/animation" },
  { title: "Comedy", filter: "/snug/genre/comedy" },
  { title: "Crime", filter: "/snug/genre/crime" },
  { title: "Documentary", filter: "/snug/genre/documentary" },
  { title: "Drama", filter: "/snug/genre/drama" },
  { title: "Family", filter: "/snug/genre/family" },
  { title: "Fantasy", filter: "/snug/genre/fantasy" },
  { title: "History", filter: "/snug/genre/history" },
  { title: "Horror", filter: "/snug/genre/horror" },
  { title: "Kids", filter: "/snug/genre/kids" },
  { title: "Music", filter: "/snug/genre/music" },
  { title: "Mystery", filter: "/snug/genre/mystery" },
  { title: "Romance", filter: "/snug/genre/romance" },
  { title: "Sci-Fi", filter: "/snug/genre/sci-fi" },
  { title: "Thriller", filter: "/snug/genre/thriller" },
  { title: "War", filter: "/snug/genre/war" },
  { title: "Western", filter: "/snug/genre/western" },
];
