// Zoryva — home-screen catalog rows.
//
// The `filter` strings are opaque keys understood by posts.ts,
// which maps each key onto TMDB-direct shelves (verified
// live 2026-12-21; the site's own SSR search pages mirror
// TMDB discover params).

export const catalog = [
  { title: "Trending Movies", filter: "/zoryva/trending-movies" },
  { title: "Popular Movies", filter: "/zoryva/popular-movies" },
  { title: "Top Rated Movies", filter: "/zoryva/toprated-movies" },
  { title: "New Movies", filter: "/zoryva/new-movies" },
  { title: "Trending TV Shows", filter: "/zoryva/trending-tv" },
  { title: "Popular TV Shows", filter: "/zoryva/popular-tv" },
  { title: "Top Rated TV Shows", filter: "/zoryva/toprated-tv" },
  { title: "Anime", filter: "/zoryva/anime" },
];

// Genre shelves (TMDB genre IDs per type; slug -> [movie, tv]).
export const genres = [
  { title: "Action", filter: "/zoryva/genre/action" },
  { title: "Adventure", filter: "/zoryva/genre/adventure" },
  { title: "Animation", filter: "/zoryva/genre/animation" },
  { title: "Comedy", filter: "/zoryva/genre/comedy" },
  { title: "Crime", filter: "/zoryva/genre/crime" },
  { title: "Documentary", filter: "/zoryva/genre/documentary" },
  { title: "Drama", filter: "/zoryva/genre/drama" },
  { title: "Family", filter: "/zoryva/genre/family" },
  { title: "Fantasy", filter: "/zoryva/genre/fantasy" },
  { title: "History", filter: "/zoryva/genre/history" },
  { title: "Horror", filter: "/zoryva/genre/horror" },
  { title: "Kids", filter: "/zoryva/genre/kids" },
  { title: "Music", filter: "/zoryva/genre/music" },
  { title: "Mystery", filter: "/zoryva/genre/mystery" },
  { title: "Romance", filter: "/zoryva/genre/romance" },
  { title: "Sci-Fi", filter: "/zoryva/genre/sci-fi" },
  { title: "Thriller", filter: "/zoryva/genre/thriller" },
  { title: "War", filter: "/zoryva/genre/war" },
  { title: "Western", filter: "/zoryva/genre/western" },
];
