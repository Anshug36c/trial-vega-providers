// ArrowTV — home-screen catalog rows.
//
// The `filter` strings are opaque keys understood by posts.ts. Most rows
// map to ArrowTV's own JSON API (`GET /api/discover`, `GET /api/trending`,
// `GET /api/categories`); the JSON shapes were verified live against
// arrowtv.net on 2026-12-21.

export const catalog = [
  { title: "Trending Now", filter: "/arrowtv/trending" },
  { title: "Popular Movies", filter: "/arrowtv/popular-movies" },
  { title: "Popular TV Shows", filter: "/arrowtv/popular-tv" },
  { title: "New Movies", filter: "/arrowtv/new-movies" },
  { title: "New TV Shows", filter: "/arrowtv/new-tv" },
  { title: "Anime", filter: "/arrowtv/anime" },
  { title: "K-Dramas", filter: "/arrowtv/kdrama" },
];

// TMDB genre IDs used by the site's Categories sheet
// (`GET /api/categories?genre=<id>&type=<movie|tv>&page=<n>`), keyed by
// slug. Movie and TV genre ID sets differ slightly in TMDB — posts.ts
// picks the ID valid for the requested type.
export const genres = [
  { title: "Action", filter: "/arrowtv/genre/action" },
  { title: "Adventure", filter: "/arrowtv/genre/adventure" },
  { title: "Animation", filter: "/arrowtv/genre/animation" },
  { title: "Comedy", filter: "/arrowtv/genre/comedy" },
  { title: "Crime", filter: "/arrowtv/genre/crime" },
  { title: "Documentary", filter: "/arrowtv/genre/documentary" },
  { title: "Drama", filter: "/arrowtv/genre/drama" },
  { title: "Family", filter: "/arrowtv/genre/family" },
  { title: "Fantasy", filter: "/arrowtv/genre/fantasy" },
  { title: "History", filter: "/arrowtv/genre/history" },
  { title: "Horror", filter: "/arrowtv/genre/horror" },
  { title: "Kids", filter: "/arrowtv/genre/kids" },
  { title: "Music", filter: "/arrowtv/genre/music" },
  { title: "Mystery", filter: "/arrowtv/genre/mystery" },
  { title: "Romance", filter: "/arrowtv/genre/romance" },
  { title: "Sci-Fi", filter: "/arrowtv/genre/sci-fi" },
  { title: "Thriller", filter: "/arrowtv/genre/thriller" },
  { title: "War", filter: "/arrowtv/genre/war" },
  { title: "Western", filter: "/arrowtv/genre/western" },
];
