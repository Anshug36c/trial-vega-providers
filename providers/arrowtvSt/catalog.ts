// ArrowTV — home-screen catalog rows.
//
// The `filter` strings are opaque keys understood by posts.ts. Most rows
// map to ArrowTV's own JSON API (`GET /api/discover`, `GET /api/trending`,
// `GET /api/categories`); the JSON shapes were verified live against
// arrowtv.net on 2026-12-21.

export const catalog = [
  { title: "Trending Now", filter: "/arrowtvst/trending" },
  { title: "Popular Movies", filter: "/arrowtvst/popular-movies" },
  { title: "Popular TV Shows", filter: "/arrowtvst/popular-tv" },
  { title: "New Movies", filter: "/arrowtvst/new-movies" },
  { title: "New TV Shows", filter: "/arrowtvst/new-tv" },
  { title: "Anime", filter: "/arrowtvst/anime" },
  { title: "K-Dramas", filter: "/arrowtvst/kdrama" },
];

// TMDB genre IDs used by the site's Categories sheet
// (`GET /api/categories?genre=<id>&type=<movie|tv>&page=<n>`), keyed by
// slug. Movie and TV genre ID sets differ slightly in TMDB — posts.ts
// picks the ID valid for the requested type.
export const genres = [
  { title: "Action", filter: "/arrowtvst/genre/action" },
  { title: "Adventure", filter: "/arrowtvst/genre/adventure" },
  { title: "Animation", filter: "/arrowtvst/genre/animation" },
  { title: "Comedy", filter: "/arrowtvst/genre/comedy" },
  { title: "Crime", filter: "/arrowtvst/genre/crime" },
  { title: "Documentary", filter: "/arrowtvst/genre/documentary" },
  { title: "Drama", filter: "/arrowtvst/genre/drama" },
  { title: "Family", filter: "/arrowtvst/genre/family" },
  { title: "Fantasy", filter: "/arrowtvst/genre/fantasy" },
  { title: "History", filter: "/arrowtvst/genre/history" },
  { title: "Horror", filter: "/arrowtvst/genre/horror" },
  { title: "Kids", filter: "/arrowtvst/genre/kids" },
  { title: "Music", filter: "/arrowtvst/genre/music" },
  { title: "Mystery", filter: "/arrowtvst/genre/mystery" },
  { title: "Romance", filter: "/arrowtvst/genre/romance" },
  { title: "Sci-Fi", filter: "/arrowtvst/genre/sci-fi" },
  { title: "Thriller", filter: "/arrowtvst/genre/thriller" },
  { title: "War", filter: "/arrowtvst/genre/war" },
  { title: "Western", filter: "/arrowtvst/genre/western" },
];
