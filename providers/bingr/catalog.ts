// Bingr — home-screen catalog rows.
//
// The `filter` strings are opaque keys understood by posts.ts,
// which maps each key onto TMDB-direct shelves (verified
// live 2026-12-21; the site's own SSR search pages mirror
// TMDB discover params).

export const catalog = [
  { title: "Trending Movies", filter: "/bingr/trending-movies" },
  { title: "Popular Movies", filter: "/bingr/popular-movies" },
  { title: "Top Rated Movies", filter: "/bingr/toprated-movies" },
  { title: "New Movies", filter: "/bingr/new-movies" },
  { title: "Trending TV Shows", filter: "/bingr/trending-tv" },
  { title: "Popular TV Shows", filter: "/bingr/popular-tv" },
  { title: "Top Rated TV Shows", filter: "/bingr/toprated-tv" },
  { title: "Anime", filter: "/bingr/anime" },
];

// Genre shelves (TMDB genre IDs per type; slug -> [movie, tv]).
export const genres = [
  { title: "Action", filter: "/bingr/genre/action" },
  { title: "Adventure", filter: "/bingr/genre/adventure" },
  { title: "Animation", filter: "/bingr/genre/animation" },
  { title: "Comedy", filter: "/bingr/genre/comedy" },
  { title: "Crime", filter: "/bingr/genre/crime" },
  { title: "Documentary", filter: "/bingr/genre/documentary" },
  { title: "Drama", filter: "/bingr/genre/drama" },
  { title: "Family", filter: "/bingr/genre/family" },
  { title: "Fantasy", filter: "/bingr/genre/fantasy" },
  { title: "History", filter: "/bingr/genre/history" },
  { title: "Horror", filter: "/bingr/genre/horror" },
  { title: "Kids", filter: "/bingr/genre/kids" },
  { title: "Music", filter: "/bingr/genre/music" },
  { title: "Mystery", filter: "/bingr/genre/mystery" },
  { title: "Romance", filter: "/bingr/genre/romance" },
  { title: "Sci-Fi", filter: "/bingr/genre/sci-fi" },
  { title: "Thriller", filter: "/bingr/genre/thriller" },
  { title: "War", filter: "/bingr/genre/war" },
  { title: "Western", filter: "/bingr/genre/western" },
];
