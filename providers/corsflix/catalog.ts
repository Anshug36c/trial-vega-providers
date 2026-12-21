// CorsFlix — home-screen catalog rows.
//
// The `filter` strings are opaque keys understood by posts.ts,
// which maps each key onto TMDB-direct shelves (verified
// live 2026-12-21; the site's own SSR search pages mirror
// TMDB discover params).

export const catalog = [
  { title: "Trending Movies", filter: "/corsflix/trending-movies" },
  { title: "Popular Movies", filter: "/corsflix/popular-movies" },
  { title: "Top Rated Movies", filter: "/corsflix/toprated-movies" },
  { title: "New Movies", filter: "/corsflix/new-movies" },
  { title: "Trending TV Shows", filter: "/corsflix/trending-tv" },
  { title: "Popular TV Shows", filter: "/corsflix/popular-tv" },
  { title: "Top Rated TV Shows", filter: "/corsflix/toprated-tv" },
  { title: "Anime", filter: "/corsflix/anime" },
];

// Genre shelves (TMDB genre IDs per type; slug -> [movie, tv]).
export const genres = [
  { title: "Action", filter: "/corsflix/genre/action" },
  { title: "Adventure", filter: "/corsflix/genre/adventure" },
  { title: "Animation", filter: "/corsflix/genre/animation" },
  { title: "Comedy", filter: "/corsflix/genre/comedy" },
  { title: "Crime", filter: "/corsflix/genre/crime" },
  { title: "Documentary", filter: "/corsflix/genre/documentary" },
  { title: "Drama", filter: "/corsflix/genre/drama" },
  { title: "Family", filter: "/corsflix/genre/family" },
  { title: "Fantasy", filter: "/corsflix/genre/fantasy" },
  { title: "History", filter: "/corsflix/genre/history" },
  { title: "Horror", filter: "/corsflix/genre/horror" },
  { title: "Kids", filter: "/corsflix/genre/kids" },
  { title: "Music", filter: "/corsflix/genre/music" },
  { title: "Mystery", filter: "/corsflix/genre/mystery" },
  { title: "Romance", filter: "/corsflix/genre/romance" },
  { title: "Sci-Fi", filter: "/corsflix/genre/sci-fi" },
  { title: "Thriller", filter: "/corsflix/genre/thriller" },
  { title: "War", filter: "/corsflix/genre/war" },
  { title: "Western", filter: "/corsflix/genre/western" },
];
