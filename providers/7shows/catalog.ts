// 7Shows — home-screen catalog rows.
//
// The `filter` strings are opaque keys understood by posts.ts, which
// maps each key onto the site API (`GET /api/discover` on
// 7shows.st — verified live 2026-12-21).

export const catalog = [
  { title: "Trending Now", filter: "/7shows/trending" },
  { title: "Popular Movies", filter: "/7shows/popular-movies" },
  { title: "New Movies", filter: "/7shows/new-movies" },
  { title: "Popular TV Shows", filter: "/7shows/popular-tv" },
  { title: "New TV Shows", filter: "/7shows/new-tv" },
  { title: "Anime", filter: "/7shows/anime" },
  { title: "K-Dramas", filter: "/7shows/kdrama" },
];

// Genre shelves (TMDB genre IDs per type; slug -> [movie, tv]).
export const genres = [
  { title: "Action", filter: "/7shows/genre/action" },
  { title: "Adventure", filter: "/7shows/genre/adventure" },
  { title: "Animation", filter: "/7shows/genre/animation" },
  { title: "Comedy", filter: "/7shows/genre/comedy" },
  { title: "Crime", filter: "/7shows/genre/crime" },
  { title: "Documentary", filter: "/7shows/genre/documentary" },
  { title: "Drama", filter: "/7shows/genre/drama" },
  { title: "Family", filter: "/7shows/genre/family" },
  { title: "Fantasy", filter: "/7shows/genre/fantasy" },
  { title: "History", filter: "/7shows/genre/history" },
  { title: "Horror", filter: "/7shows/genre/horror" },
  { title: "Kids", filter: "/7shows/genre/kids" },
  { title: "Music", filter: "/7shows/genre/music" },
  { title: "Mystery", filter: "/7shows/genre/mystery" },
  { title: "Romance", filter: "/7shows/genre/romance" },
  { title: "Sci-Fi", filter: "/7shows/genre/sci-fi" },
  { title: "Thriller", filter: "/7shows/genre/thriller" },
  { title: "War", filter: "/7shows/genre/war" },
  { title: "Western", filter: "/7shows/genre/western" },
];
