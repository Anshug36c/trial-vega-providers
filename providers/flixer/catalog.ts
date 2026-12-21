// Flixer — home-screen catalog rows.
//
// The `filter` strings are opaque keys understood by posts.ts,
// which maps each key onto TMDB-direct shelves (verified
// live 2026-12-21; the site's own SSR search pages mirror
// TMDB discover params).

export const catalog = [
  { title: "Trending Movies", filter: "/flixer/trending-movies" },
  { title: "Popular Movies", filter: "/flixer/popular-movies" },
  { title: "Top Rated Movies", filter: "/flixer/toprated-movies" },
  { title: "New Movies", filter: "/flixer/new-movies" },
  { title: "Trending TV Shows", filter: "/flixer/trending-tv" },
  { title: "Popular TV Shows", filter: "/flixer/popular-tv" },
  { title: "Top Rated TV Shows", filter: "/flixer/toprated-tv" },
  { title: "Anime", filter: "/flixer/anime" },
];

// Genre shelves (TMDB genre IDs per type; slug -> [movie, tv]).
export const genres = [
  { title: "Action", filter: "/flixer/genre/action" },
  { title: "Adventure", filter: "/flixer/genre/adventure" },
  { title: "Animation", filter: "/flixer/genre/animation" },
  { title: "Comedy", filter: "/flixer/genre/comedy" },
  { title: "Crime", filter: "/flixer/genre/crime" },
  { title: "Documentary", filter: "/flixer/genre/documentary" },
  { title: "Drama", filter: "/flixer/genre/drama" },
  { title: "Family", filter: "/flixer/genre/family" },
  { title: "Fantasy", filter: "/flixer/genre/fantasy" },
  { title: "History", filter: "/flixer/genre/history" },
  { title: "Horror", filter: "/flixer/genre/horror" },
  { title: "Kids", filter: "/flixer/genre/kids" },
  { title: "Music", filter: "/flixer/genre/music" },
  { title: "Mystery", filter: "/flixer/genre/mystery" },
  { title: "Romance", filter: "/flixer/genre/romance" },
  { title: "Sci-Fi", filter: "/flixer/genre/sci-fi" },
  { title: "Thriller", filter: "/flixer/genre/thriller" },
  { title: "War", filter: "/flixer/genre/war" },
  { title: "Western", filter: "/flixer/genre/western" },
];
