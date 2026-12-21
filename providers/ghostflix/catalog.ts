// Ghostflix — home-screen catalog rows.
//
// The `filter` strings are opaque keys understood by posts.ts,
// which maps each key onto TMDB-direct shelves (verified
// live 2026-12-21; the site's own SSR search pages mirror
// TMDB discover params).

export const catalog = [
  { title: "Trending Movies", filter: "/ghostflix/trending-movies" },
  { title: "Popular Movies", filter: "/ghostflix/popular-movies" },
  { title: "Top Rated Movies", filter: "/ghostflix/toprated-movies" },
  { title: "New Movies", filter: "/ghostflix/new-movies" },
  { title: "Trending TV Shows", filter: "/ghostflix/trending-tv" },
  { title: "Popular TV Shows", filter: "/ghostflix/popular-tv" },
  { title: "Top Rated TV Shows", filter: "/ghostflix/toprated-tv" },
  { title: "Anime", filter: "/ghostflix/anime" },
];

// Genre shelves (TMDB genre IDs per type; slug -> [movie, tv]).
export const genres = [
  { title: "Action", filter: "/ghostflix/genre/action" },
  { title: "Adventure", filter: "/ghostflix/genre/adventure" },
  { title: "Animation", filter: "/ghostflix/genre/animation" },
  { title: "Comedy", filter: "/ghostflix/genre/comedy" },
  { title: "Crime", filter: "/ghostflix/genre/crime" },
  { title: "Documentary", filter: "/ghostflix/genre/documentary" },
  { title: "Drama", filter: "/ghostflix/genre/drama" },
  { title: "Family", filter: "/ghostflix/genre/family" },
  { title: "Fantasy", filter: "/ghostflix/genre/fantasy" },
  { title: "History", filter: "/ghostflix/genre/history" },
  { title: "Horror", filter: "/ghostflix/genre/horror" },
  { title: "Kids", filter: "/ghostflix/genre/kids" },
  { title: "Music", filter: "/ghostflix/genre/music" },
  { title: "Mystery", filter: "/ghostflix/genre/mystery" },
  { title: "Romance", filter: "/ghostflix/genre/romance" },
  { title: "Sci-Fi", filter: "/ghostflix/genre/sci-fi" },
  { title: "Thriller", filter: "/ghostflix/genre/thriller" },
  { title: "War", filter: "/ghostflix/genre/war" },
  { title: "Western", filter: "/ghostflix/genre/western" },
];
