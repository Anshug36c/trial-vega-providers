// Redflix — home-screen catalog rows.
//
// The `filter` strings are opaque keys understood by posts.ts,
// which maps each key onto TMDB-direct shelves (verified
// live 2026-12-21; the site's own SSR search pages mirror
// TMDB discover params).

export const catalog = [
  { title: "Trending Movies", filter: "/redflix/trending-movies" },
  { title: "Popular Movies", filter: "/redflix/popular-movies" },
  { title: "Top Rated Movies", filter: "/redflix/toprated-movies" },
  { title: "New Movies", filter: "/redflix/new-movies" },
  { title: "Trending TV Shows", filter: "/redflix/trending-tv" },
  { title: "Popular TV Shows", filter: "/redflix/popular-tv" },
  { title: "Top Rated TV Shows", filter: "/redflix/toprated-tv" },
  { title: "Anime", filter: "/redflix/anime" },
];

// Genre shelves (TMDB genre IDs per type; slug -> [movie, tv]).
export const genres = [
  { title: "Action", filter: "/redflix/genre/action" },
  { title: "Adventure", filter: "/redflix/genre/adventure" },
  { title: "Animation", filter: "/redflix/genre/animation" },
  { title: "Comedy", filter: "/redflix/genre/comedy" },
  { title: "Crime", filter: "/redflix/genre/crime" },
  { title: "Documentary", filter: "/redflix/genre/documentary" },
  { title: "Drama", filter: "/redflix/genre/drama" },
  { title: "Family", filter: "/redflix/genre/family" },
  { title: "Fantasy", filter: "/redflix/genre/fantasy" },
  { title: "History", filter: "/redflix/genre/history" },
  { title: "Horror", filter: "/redflix/genre/horror" },
  { title: "Kids", filter: "/redflix/genre/kids" },
  { title: "Music", filter: "/redflix/genre/music" },
  { title: "Mystery", filter: "/redflix/genre/mystery" },
  { title: "Romance", filter: "/redflix/genre/romance" },
  { title: "Sci-Fi", filter: "/redflix/genre/sci-fi" },
  { title: "Thriller", filter: "/redflix/genre/thriller" },
  { title: "War", filter: "/redflix/genre/war" },
  { title: "Western", filter: "/redflix/genre/western" },
];
