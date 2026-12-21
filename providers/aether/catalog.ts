// Aether — home-screen catalog rows.
//
// The `filter` strings are opaque keys understood by posts.ts,
// which maps each key onto TMDB-direct shelves (verified
// live 2026-12-21; the site's own SSR search pages mirror
// TMDB discover params).

export const catalog = [
  { title: "Trending Movies", filter: "/aether/trending-movies" },
  { title: "Popular Movies", filter: "/aether/popular-movies" },
  { title: "Top Rated Movies", filter: "/aether/toprated-movies" },
  { title: "New Movies", filter: "/aether/new-movies" },
  { title: "Trending TV Shows", filter: "/aether/trending-tv" },
  { title: "Popular TV Shows", filter: "/aether/popular-tv" },
  { title: "Top Rated TV Shows", filter: "/aether/toprated-tv" },
  { title: "Anime", filter: "/aether/anime" },
];

// Genre shelves (TMDB genre IDs per type; slug -> [movie, tv]).
export const genres = [
  { title: "Action", filter: "/aether/genre/action" },
  { title: "Adventure", filter: "/aether/genre/adventure" },
  { title: "Animation", filter: "/aether/genre/animation" },
  { title: "Comedy", filter: "/aether/genre/comedy" },
  { title: "Crime", filter: "/aether/genre/crime" },
  { title: "Documentary", filter: "/aether/genre/documentary" },
  { title: "Drama", filter: "/aether/genre/drama" },
  { title: "Family", filter: "/aether/genre/family" },
  { title: "Fantasy", filter: "/aether/genre/fantasy" },
  { title: "History", filter: "/aether/genre/history" },
  { title: "Horror", filter: "/aether/genre/horror" },
  { title: "Kids", filter: "/aether/genre/kids" },
  { title: "Music", filter: "/aether/genre/music" },
  { title: "Mystery", filter: "/aether/genre/mystery" },
  { title: "Romance", filter: "/aether/genre/romance" },
  { title: "Sci-Fi", filter: "/aether/genre/sci-fi" },
  { title: "Thriller", filter: "/aether/genre/thriller" },
  { title: "War", filter: "/aether/genre/war" },
  { title: "Western", filter: "/aether/genre/western" },
];
