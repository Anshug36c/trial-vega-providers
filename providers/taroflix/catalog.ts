// TaroFlix — home-screen catalog rows.
//
// The `filter` strings are opaque keys understood by posts.ts,
// which maps each key onto TMDB-direct shelves (verified
// live 2026-12-21; the site's own SSR search pages mirror
// TMDB discover params).

export const catalog = [
  { title: "Trending Movies", filter: "/taroflix/trending-movies" },
  { title: "Popular Movies", filter: "/taroflix/popular-movies" },
  { title: "Top Rated Movies", filter: "/taroflix/toprated-movies" },
  { title: "New Movies", filter: "/taroflix/new-movies" },
  { title: "Trending TV Shows", filter: "/taroflix/trending-tv" },
  { title: "Popular TV Shows", filter: "/taroflix/popular-tv" },
  { title: "Top Rated TV Shows", filter: "/taroflix/toprated-tv" },
  { title: "Anime", filter: "/taroflix/anime" },
];

// Genre shelves (TMDB genre IDs per type; slug -> [movie, tv]).
export const genres = [
  { title: "Action", filter: "/taroflix/genre/action" },
  { title: "Adventure", filter: "/taroflix/genre/adventure" },
  { title: "Animation", filter: "/taroflix/genre/animation" },
  { title: "Comedy", filter: "/taroflix/genre/comedy" },
  { title: "Crime", filter: "/taroflix/genre/crime" },
  { title: "Documentary", filter: "/taroflix/genre/documentary" },
  { title: "Drama", filter: "/taroflix/genre/drama" },
  { title: "Family", filter: "/taroflix/genre/family" },
  { title: "Fantasy", filter: "/taroflix/genre/fantasy" },
  { title: "History", filter: "/taroflix/genre/history" },
  { title: "Horror", filter: "/taroflix/genre/horror" },
  { title: "Kids", filter: "/taroflix/genre/kids" },
  { title: "Music", filter: "/taroflix/genre/music" },
  { title: "Mystery", filter: "/taroflix/genre/mystery" },
  { title: "Romance", filter: "/taroflix/genre/romance" },
  { title: "Sci-Fi", filter: "/taroflix/genre/sci-fi" },
  { title: "Thriller", filter: "/taroflix/genre/thriller" },
  { title: "War", filter: "/taroflix/genre/war" },
  { title: "Western", filter: "/taroflix/genre/western" },
];
