// Catflix — home-screen catalog rows.
//
// The `filter` strings are opaque keys understood by posts.ts, which
// maps each key onto the site TMDB proxy
// (verified live 2026-12-21).

export const catalog = [
  { title: "Trending Now", filter: "/catflix/trending" },
  { title: "Popular Movies", filter: "/catflix/popular-movies" },
  { title: "New Movies", filter: "/catflix/new-movies" },
  { title: "Popular TV Shows", filter: "/catflix/popular-tv" },
  { title: "New TV Shows", filter: "/catflix/new-tv" },
  { title: "Anime", filter: "/catflix/anime" },
  { title: "K-Dramas", filter: "/catflix/kdrama" },
];

// Genre shelves (TMDB genre IDs per type; slug -> [movie, tv]).
export const genres = [
  { title: "Action", filter: "/catflix/genre/action" },
  { title: "Adventure", filter: "/catflix/genre/adventure" },
  { title: "Animation", filter: "/catflix/genre/animation" },
  { title: "Comedy", filter: "/catflix/genre/comedy" },
  { title: "Crime", filter: "/catflix/genre/crime" },
  { title: "Documentary", filter: "/catflix/genre/documentary" },
  { title: "Drama", filter: "/catflix/genre/drama" },
  { title: "Family", filter: "/catflix/genre/family" },
  { title: "Fantasy", filter: "/catflix/genre/fantasy" },
  { title: "History", filter: "/catflix/genre/history" },
  { title: "Horror", filter: "/catflix/genre/horror" },
  { title: "Kids", filter: "/catflix/genre/kids" },
  { title: "Music", filter: "/catflix/genre/music" },
  { title: "Mystery", filter: "/catflix/genre/mystery" },
  { title: "Romance", filter: "/catflix/genre/romance" },
  { title: "Sci-Fi", filter: "/catflix/genre/sci-fi" },
  { title: "Thriller", filter: "/catflix/genre/thriller" },
  { title: "War", filter: "/catflix/genre/war" },
  { title: "Western", filter: "/catflix/genre/western" },
];
