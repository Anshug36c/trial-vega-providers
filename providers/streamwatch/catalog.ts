// StreamWatch — home-screen catalog rows.
//
// The `filter` strings are opaque keys understood by posts.ts,
// which maps each key onto TMDB-direct shelves (verified
// live 2026-12-21; the site's own SSR search pages mirror
// TMDB discover params).

export const catalog = [
  { title: "Trending Movies", filter: "/streamwatch/trending-movies" },
  { title: "Popular Movies", filter: "/streamwatch/popular-movies" },
  { title: "Top Rated Movies", filter: "/streamwatch/toprated-movies" },
  { title: "New Movies", filter: "/streamwatch/new-movies" },
  { title: "Trending TV Shows", filter: "/streamwatch/trending-tv" },
  { title: "Popular TV Shows", filter: "/streamwatch/popular-tv" },
  { title: "Top Rated TV Shows", filter: "/streamwatch/toprated-tv" },
  { title: "Anime", filter: "/streamwatch/anime" },
];

// Genre shelves (TMDB genre IDs per type; slug -> [movie, tv]).
export const genres = [
  { title: "Action", filter: "/streamwatch/genre/action" },
  { title: "Adventure", filter: "/streamwatch/genre/adventure" },
  { title: "Animation", filter: "/streamwatch/genre/animation" },
  { title: "Comedy", filter: "/streamwatch/genre/comedy" },
  { title: "Crime", filter: "/streamwatch/genre/crime" },
  { title: "Documentary", filter: "/streamwatch/genre/documentary" },
  { title: "Drama", filter: "/streamwatch/genre/drama" },
  { title: "Family", filter: "/streamwatch/genre/family" },
  { title: "Fantasy", filter: "/streamwatch/genre/fantasy" },
  { title: "History", filter: "/streamwatch/genre/history" },
  { title: "Horror", filter: "/streamwatch/genre/horror" },
  { title: "Kids", filter: "/streamwatch/genre/kids" },
  { title: "Music", filter: "/streamwatch/genre/music" },
  { title: "Mystery", filter: "/streamwatch/genre/mystery" },
  { title: "Romance", filter: "/streamwatch/genre/romance" },
  { title: "Sci-Fi", filter: "/streamwatch/genre/sci-fi" },
  { title: "Thriller", filter: "/streamwatch/genre/thriller" },
  { title: "War", filter: "/streamwatch/genre/war" },
  { title: "Western", filter: "/streamwatch/genre/western" },
];
