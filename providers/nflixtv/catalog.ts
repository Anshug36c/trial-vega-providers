// Nflix — home-screen catalog rows.
//
// The `filter` strings are opaque keys understood by posts.ts,
// which maps each key onto TMDB-direct shelves (verified
// live 2026-12-21; the site's own SSR search pages mirror
// TMDB discover params).

export const catalog = [
  { title: "Trending Movies", filter: "/nflixtv/trending-movies" },
  { title: "Popular Movies", filter: "/nflixtv/popular-movies" },
  { title: "Top Rated Movies", filter: "/nflixtv/toprated-movies" },
  { title: "New Movies", filter: "/nflixtv/new-movies" },
  { title: "Trending TV Shows", filter: "/nflixtv/trending-tv" },
  { title: "Popular TV Shows", filter: "/nflixtv/popular-tv" },
  { title: "Top Rated TV Shows", filter: "/nflixtv/toprated-tv" },
  { title: "Anime", filter: "/nflixtv/anime" },
];

// Genre shelves (TMDB genre IDs per type; slug -> [movie, tv]).
export const genres = [
  { title: "Action", filter: "/nflixtv/genre/action" },
  { title: "Adventure", filter: "/nflixtv/genre/adventure" },
  { title: "Animation", filter: "/nflixtv/genre/animation" },
  { title: "Comedy", filter: "/nflixtv/genre/comedy" },
  { title: "Crime", filter: "/nflixtv/genre/crime" },
  { title: "Documentary", filter: "/nflixtv/genre/documentary" },
  { title: "Drama", filter: "/nflixtv/genre/drama" },
  { title: "Family", filter: "/nflixtv/genre/family" },
  { title: "Fantasy", filter: "/nflixtv/genre/fantasy" },
  { title: "History", filter: "/nflixtv/genre/history" },
  { title: "Horror", filter: "/nflixtv/genre/horror" },
  { title: "Kids", filter: "/nflixtv/genre/kids" },
  { title: "Music", filter: "/nflixtv/genre/music" },
  { title: "Mystery", filter: "/nflixtv/genre/mystery" },
  { title: "Romance", filter: "/nflixtv/genre/romance" },
  { title: "Sci-Fi", filter: "/nflixtv/genre/sci-fi" },
  { title: "Thriller", filter: "/nflixtv/genre/thriller" },
  { title: "War", filter: "/nflixtv/genre/war" },
  { title: "Western", filter: "/nflixtv/genre/western" },
];
