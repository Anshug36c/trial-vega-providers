// Moonflix — home-screen catalog rows.
//
// The `filter` strings are opaque keys understood by posts.ts,
// which maps each key onto TMDB-direct shelves (verified
// live 2026-12-21; the site's own SSR search pages mirror
// TMDB discover params).

export const catalog = [
  { title: "Trending Movies", filter: "/moonflix/trending-movies" },
  { title: "Popular Movies", filter: "/moonflix/popular-movies" },
  { title: "Top Rated Movies", filter: "/moonflix/toprated-movies" },
  { title: "New Movies", filter: "/moonflix/new-movies" },
  { title: "Trending TV Shows", filter: "/moonflix/trending-tv" },
  { title: "Popular TV Shows", filter: "/moonflix/popular-tv" },
  { title: "Top Rated TV Shows", filter: "/moonflix/toprated-tv" },
  { title: "Anime", filter: "/moonflix/anime" },
];

// Genre shelves (TMDB genre IDs per type; slug -> [movie, tv]).
export const genres = [
  { title: "Action", filter: "/moonflix/genre/action" },
  { title: "Adventure", filter: "/moonflix/genre/adventure" },
  { title: "Animation", filter: "/moonflix/genre/animation" },
  { title: "Comedy", filter: "/moonflix/genre/comedy" },
  { title: "Crime", filter: "/moonflix/genre/crime" },
  { title: "Documentary", filter: "/moonflix/genre/documentary" },
  { title: "Drama", filter: "/moonflix/genre/drama" },
  { title: "Family", filter: "/moonflix/genre/family" },
  { title: "Fantasy", filter: "/moonflix/genre/fantasy" },
  { title: "History", filter: "/moonflix/genre/history" },
  { title: "Horror", filter: "/moonflix/genre/horror" },
  { title: "Kids", filter: "/moonflix/genre/kids" },
  { title: "Music", filter: "/moonflix/genre/music" },
  { title: "Mystery", filter: "/moonflix/genre/mystery" },
  { title: "Romance", filter: "/moonflix/genre/romance" },
  { title: "Sci-Fi", filter: "/moonflix/genre/sci-fi" },
  { title: "Thriller", filter: "/moonflix/genre/thriller" },
  { title: "War", filter: "/moonflix/genre/war" },
  { title: "Western", filter: "/moonflix/genre/western" },
];
