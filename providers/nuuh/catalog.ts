// Nuuh — home-screen catalog rows.
//
// The `filter` strings are opaque keys understood by posts.ts,
// which maps each key onto TMDB-direct shelves (verified
// live 2026-12-21; the site's own SSR search pages mirror
// TMDB discover params).

export const catalog = [
  { title: "Trending Movies", filter: "/nuuh/trending-movies" },
  { title: "Popular Movies", filter: "/nuuh/popular-movies" },
  { title: "Top Rated Movies", filter: "/nuuh/toprated-movies" },
  { title: "New Movies", filter: "/nuuh/new-movies" },
  { title: "Trending TV Shows", filter: "/nuuh/trending-tv" },
  { title: "Popular TV Shows", filter: "/nuuh/popular-tv" },
  { title: "Top Rated TV Shows", filter: "/nuuh/toprated-tv" },
  { title: "Anime", filter: "/nuuh/anime" },
];

// Genre shelves (TMDB genre IDs per type; slug -> [movie, tv]).
export const genres = [
  { title: "Action", filter: "/nuuh/genre/action" },
  { title: "Adventure", filter: "/nuuh/genre/adventure" },
  { title: "Animation", filter: "/nuuh/genre/animation" },
  { title: "Comedy", filter: "/nuuh/genre/comedy" },
  { title: "Crime", filter: "/nuuh/genre/crime" },
  { title: "Documentary", filter: "/nuuh/genre/documentary" },
  { title: "Drama", filter: "/nuuh/genre/drama" },
  { title: "Family", filter: "/nuuh/genre/family" },
  { title: "Fantasy", filter: "/nuuh/genre/fantasy" },
  { title: "History", filter: "/nuuh/genre/history" },
  { title: "Horror", filter: "/nuuh/genre/horror" },
  { title: "Kids", filter: "/nuuh/genre/kids" },
  { title: "Music", filter: "/nuuh/genre/music" },
  { title: "Mystery", filter: "/nuuh/genre/mystery" },
  { title: "Romance", filter: "/nuuh/genre/romance" },
  { title: "Sci-Fi", filter: "/nuuh/genre/sci-fi" },
  { title: "Thriller", filter: "/nuuh/genre/thriller" },
  { title: "War", filter: "/nuuh/genre/war" },
  { title: "Western", filter: "/nuuh/genre/western" },
];
