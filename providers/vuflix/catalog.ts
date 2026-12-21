// Vuflix — home-screen catalog rows.
//
// The `filter` strings are opaque keys understood by posts.ts,
// which maps each key onto the site's SSR browse pages
// (/movies, /tv-series, /top-imdb, /anime — verified live
// 2026-12-21).

export const catalog = [
  { title: "Trending Movies", filter: "/vuflix/trending-movies" },
  { title: "Popular Movies", filter: "/vuflix/popular-movies" },
  { title: "Top Rated Movies", filter: "/vuflix/toprated-movies" },
  { title: "New Movies", filter: "/vuflix/new-movies" },
  { title: "Trending TV Shows", filter: "/vuflix/trending-tv" },
  { title: "Popular TV Shows", filter: "/vuflix/popular-tv" },
  { title: "Top Rated TV Shows", filter: "/vuflix/toprated-tv" },
  { title: "Anime", filter: "/vuflix/anime" },
];

// Genre shelves (TMDB genre IDs per type; slug -> [movie, tv]).
export const genres = [
  { title: "Action", filter: "/vuflix/genre/action" },
  { title: "Adventure", filter: "/vuflix/genre/adventure" },
  { title: "Animation", filter: "/vuflix/genre/animation" },
  { title: "Comedy", filter: "/vuflix/genre/comedy" },
  { title: "Crime", filter: "/vuflix/genre/crime" },
  { title: "Documentary", filter: "/vuflix/genre/documentary" },
  { title: "Drama", filter: "/vuflix/genre/drama" },
  { title: "Family", filter: "/vuflix/genre/family" },
  { title: "Fantasy", filter: "/vuflix/genre/fantasy" },
  { title: "History", filter: "/vuflix/genre/history" },
  { title: "Horror", filter: "/vuflix/genre/horror" },
  { title: "Kids", filter: "/vuflix/genre/kids" },
  { title: "Music", filter: "/vuflix/genre/music" },
  { title: "Mystery", filter: "/vuflix/genre/mystery" },
  { title: "Romance", filter: "/vuflix/genre/romance" },
  { title: "Sci-Fi", filter: "/vuflix/genre/sci-fi" },
  { title: "Thriller", filter: "/vuflix/genre/thriller" },
  { title: "War", filter: "/vuflix/genre/war" },
  { title: "Western", filter: "/vuflix/genre/western" },
];
