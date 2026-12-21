// 4Movie — home-screen catalog rows.
//
// The `filter` strings are opaque keys understood by posts.ts,
// which maps each key onto TMDB-direct shelves (verified
// live 2026-12-21; the site's own SSR search pages mirror
// TMDB discover params).

export const catalog = [
  { title: "Trending Movies", filter: "/4movie/trending-movies" },
  { title: "Popular Movies", filter: "/4movie/popular-movies" },
  { title: "Top Rated Movies", filter: "/4movie/toprated-movies" },
  { title: "New Movies", filter: "/4movie/new-movies" },
  { title: "Trending TV Shows", filter: "/4movie/trending-tv" },
  { title: "Popular TV Shows", filter: "/4movie/popular-tv" },
  { title: "Top Rated TV Shows", filter: "/4movie/toprated-tv" },
  { title: "Anime", filter: "/4movie/anime" },
];

// Genre shelves (TMDB genre IDs per type; slug -> [movie, tv]).
export const genres = [
  { title: "Action", filter: "/4movie/genre/action" },
  { title: "Adventure", filter: "/4movie/genre/adventure" },
  { title: "Animation", filter: "/4movie/genre/animation" },
  { title: "Comedy", filter: "/4movie/genre/comedy" },
  { title: "Crime", filter: "/4movie/genre/crime" },
  { title: "Documentary", filter: "/4movie/genre/documentary" },
  { title: "Drama", filter: "/4movie/genre/drama" },
  { title: "Family", filter: "/4movie/genre/family" },
  { title: "Fantasy", filter: "/4movie/genre/fantasy" },
  { title: "History", filter: "/4movie/genre/history" },
  { title: "Horror", filter: "/4movie/genre/horror" },
  { title: "Kids", filter: "/4movie/genre/kids" },
  { title: "Music", filter: "/4movie/genre/music" },
  { title: "Mystery", filter: "/4movie/genre/mystery" },
  { title: "Romance", filter: "/4movie/genre/romance" },
  { title: "Sci-Fi", filter: "/4movie/genre/sci-fi" },
  { title: "Thriller", filter: "/4movie/genre/thriller" },
  { title: "War", filter: "/4movie/genre/war" },
  { title: "Western", filter: "/4movie/genre/western" },
];
