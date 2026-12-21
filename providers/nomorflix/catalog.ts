// NomorFlix — home-screen catalog rows.
//
// The `filter` strings are opaque keys understood by posts.ts,
// which maps each key onto TMDB-direct shelves (verified
// live 2026-12-21; the site's own SSR search pages mirror
// TMDB discover params).

export const catalog = [
  { title: "Trending Movies", filter: "/nomorflix/trending-movies" },
  { title: "Popular Movies", filter: "/nomorflix/popular-movies" },
  { title: "Top Rated Movies", filter: "/nomorflix/toprated-movies" },
  { title: "New Movies", filter: "/nomorflix/new-movies" },
  { title: "Trending TV Shows", filter: "/nomorflix/trending-tv" },
  { title: "Popular TV Shows", filter: "/nomorflix/popular-tv" },
  { title: "Top Rated TV Shows", filter: "/nomorflix/toprated-tv" },
  { title: "Anime", filter: "/nomorflix/anime" },
];

// Genre shelves (TMDB genre IDs per type; slug -> [movie, tv]).
export const genres = [
  { title: "Action", filter: "/nomorflix/genre/action" },
  { title: "Adventure", filter: "/nomorflix/genre/adventure" },
  { title: "Animation", filter: "/nomorflix/genre/animation" },
  { title: "Comedy", filter: "/nomorflix/genre/comedy" },
  { title: "Crime", filter: "/nomorflix/genre/crime" },
  { title: "Documentary", filter: "/nomorflix/genre/documentary" },
  { title: "Drama", filter: "/nomorflix/genre/drama" },
  { title: "Family", filter: "/nomorflix/genre/family" },
  { title: "Fantasy", filter: "/nomorflix/genre/fantasy" },
  { title: "History", filter: "/nomorflix/genre/history" },
  { title: "Horror", filter: "/nomorflix/genre/horror" },
  { title: "Kids", filter: "/nomorflix/genre/kids" },
  { title: "Music", filter: "/nomorflix/genre/music" },
  { title: "Mystery", filter: "/nomorflix/genre/mystery" },
  { title: "Romance", filter: "/nomorflix/genre/romance" },
  { title: "Sci-Fi", filter: "/nomorflix/genre/sci-fi" },
  { title: "Thriller", filter: "/nomorflix/genre/thriller" },
  { title: "War", filter: "/nomorflix/genre/war" },
  { title: "Western", filter: "/nomorflix/genre/western" },
];
