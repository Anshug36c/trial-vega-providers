// Cinezo — home-screen catalog rows.
//
// The `filter` strings are opaque keys understood by posts.ts. Most rows
// map to Cinezo's own JSON API (`GET /api/discover`, `GET /api/trending`,
// `GET /api/categories`); the JSON shapes were verified live against
// cinezo.st on 2026-12-21.

export const catalog = [
  { title: "Trending Now", filter: "/cinezo/trending" },
  { title: "Popular Movies", filter: "/cinezo/popular-movies" },
  { title: "Popular TV Shows", filter: "/cinezo/popular-tv" },
  { title: "New Movies", filter: "/cinezo/new-movies" },
  { title: "New TV Shows", filter: "/cinezo/new-tv" },
  { title: "Anime", filter: "/cinezo/anime" },
  { title: "K-Dramas", filter: "/cinezo/kdrama" },
];

// TMDB genre IDs used by the site's Categories sheet
// (`GET /api/categories?genre=<id>&type=<movie|tv>&page=<n>`), keyed by
// slug. Movie and TV genre ID sets differ slightly in TMDB — posts.ts
// picks the ID valid for the requested type.
export const genres = [
  { title: "Action", filter: "/cinezo/genre/action" },
  { title: "Adventure", filter: "/cinezo/genre/adventure" },
  { title: "Animation", filter: "/cinezo/genre/animation" },
  { title: "Comedy", filter: "/cinezo/genre/comedy" },
  { title: "Crime", filter: "/cinezo/genre/crime" },
  { title: "Documentary", filter: "/cinezo/genre/documentary" },
  { title: "Drama", filter: "/cinezo/genre/drama" },
  { title: "Family", filter: "/cinezo/genre/family" },
  { title: "Fantasy", filter: "/cinezo/genre/fantasy" },
  { title: "History", filter: "/cinezo/genre/history" },
  { title: "Horror", filter: "/cinezo/genre/horror" },
  { title: "Kids", filter: "/cinezo/genre/kids" },
  { title: "Music", filter: "/cinezo/genre/music" },
  { title: "Mystery", filter: "/cinezo/genre/mystery" },
  { title: "Romance", filter: "/cinezo/genre/romance" },
  { title: "Sci-Fi", filter: "/cinezo/genre/sci-fi" },
  { title: "Thriller", filter: "/cinezo/genre/thriller" },
  { title: "War", filter: "/cinezo/genre/war" },
  { title: "Western", filter: "/cinezo/genre/western" },
];
