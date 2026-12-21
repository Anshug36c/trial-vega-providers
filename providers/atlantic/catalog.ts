// Atlantic — home-screen catalog rows.
//
// The `filter` strings are opaque keys understood by posts.ts, which
// maps each key onto the site TMDB proxy
// (verified live 2026-12-21).

export const catalog = [
  { title: "Trending Now", filter: "/atlantic/trending" },
  { title: "Popular Movies", filter: "/atlantic/popular-movies" },
  { title: "New Movies", filter: "/atlantic/new-movies" },
  { title: "Popular TV Shows", filter: "/atlantic/popular-tv" },
  { title: "New TV Shows", filter: "/atlantic/new-tv" },
  { title: "Anime", filter: "/atlantic/anime" },
  { title: "K-Dramas", filter: "/atlantic/kdrama" },
];

// Genre shelves (TMDB genre IDs per type; slug -> [movie, tv]).
export const genres = [
  { title: "Action", filter: "/atlantic/genre/action" },
  { title: "Adventure", filter: "/atlantic/genre/adventure" },
  { title: "Animation", filter: "/atlantic/genre/animation" },
  { title: "Comedy", filter: "/atlantic/genre/comedy" },
  { title: "Crime", filter: "/atlantic/genre/crime" },
  { title: "Documentary", filter: "/atlantic/genre/documentary" },
  { title: "Drama", filter: "/atlantic/genre/drama" },
  { title: "Family", filter: "/atlantic/genre/family" },
  { title: "Fantasy", filter: "/atlantic/genre/fantasy" },
  { title: "History", filter: "/atlantic/genre/history" },
  { title: "Horror", filter: "/atlantic/genre/horror" },
  { title: "Kids", filter: "/atlantic/genre/kids" },
  { title: "Music", filter: "/atlantic/genre/music" },
  { title: "Mystery", filter: "/atlantic/genre/mystery" },
  { title: "Romance", filter: "/atlantic/genre/romance" },
  { title: "Sci-Fi", filter: "/atlantic/genre/sci-fi" },
  { title: "Thriller", filter: "/atlantic/genre/thriller" },
  { title: "War", filter: "/atlantic/genre/war" },
  { title: "Western", filter: "/atlantic/genre/western" },
];
