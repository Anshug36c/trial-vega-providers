// Racz — home-screen catalog rows.
//
// The `filter` strings are opaque keys understood by posts.ts, which
// maps each key onto Racz's TMDB proxy (`/api/tmdb/...` on
// https://db.wecollege.net/3 — verified live 2026-12-21).

export const catalog = [
  { title: "Trending Now", filter: "/racz/trending" },
  { title: "Popular Movies", filter: "/racz/popular-movies" },
  { title: "New Movies", filter: "/racz/new-movies" },
  { title: "Popular TV Shows", filter: "/racz/popular-tv" },
  { title: "New TV Shows", filter: "/racz/new-tv" },
  { title: "Anime", filter: "/racz/anime" },
  { title: "K-Dramas", filter: "/racz/kdrama" },
];

// Genre shelves (TMDB genre IDs per type; slug -> [movie, tv]).
export const genres = [
  { title: "Action", filter: "/racz/genre/action" },
  { title: "Adventure", filter: "/racz/genre/adventure" },
  { title: "Animation", filter: "/racz/genre/animation" },
  { title: "Comedy", filter: "/racz/genre/comedy" },
  { title: "Crime", filter: "/racz/genre/crime" },
  { title: "Documentary", filter: "/racz/genre/documentary" },
  { title: "Drama", filter: "/racz/genre/drama" },
  { title: "Family", filter: "/racz/genre/family" },
  { title: "Fantasy", filter: "/racz/genre/fantasy" },
  { title: "History", filter: "/racz/genre/history" },
  { title: "Horror", filter: "/racz/genre/horror" },
  { title: "Kids", filter: "/racz/genre/kids" },
  { title: "Music", filter: "/racz/genre/music" },
  { title: "Mystery", filter: "/racz/genre/mystery" },
  { title: "Romance", filter: "/racz/genre/romance" },
  { title: "Sci-Fi", filter: "/racz/genre/sci-fi" },
  { title: "Thriller", filter: "/racz/genre/thriller" },
  { title: "War", filter: "/racz/genre/war" },
  { title: "Western", filter: "/racz/genre/western" },
];
