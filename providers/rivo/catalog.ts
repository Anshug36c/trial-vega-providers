// Rivo — home-screen catalog rows.
//
// The `filter` strings are opaque keys understood by posts.ts,
// which maps each key onto TMDB-direct shelves (verified
// live 2026-12-21; the site's own SSR search pages mirror
// TMDB discover params).

export const catalog = [
  { title: "Trending Movies", filter: "/rivo/trending-movies" },
  { title: "Popular Movies", filter: "/rivo/popular-movies" },
  { title: "Top Rated Movies", filter: "/rivo/toprated-movies" },
  { title: "New Movies", filter: "/rivo/new-movies" },
  { title: "Trending TV Shows", filter: "/rivo/trending-tv" },
  { title: "Popular TV Shows", filter: "/rivo/popular-tv" },
  { title: "Top Rated TV Shows", filter: "/rivo/toprated-tv" },
  { title: "Anime", filter: "/rivo/anime" },
];

// Genre shelves (TMDB genre IDs per type; slug -> [movie, tv]).
export const genres = [
  { title: "Action", filter: "/rivo/genre/action" },
  { title: "Adventure", filter: "/rivo/genre/adventure" },
  { title: "Animation", filter: "/rivo/genre/animation" },
  { title: "Comedy", filter: "/rivo/genre/comedy" },
  { title: "Crime", filter: "/rivo/genre/crime" },
  { title: "Documentary", filter: "/rivo/genre/documentary" },
  { title: "Drama", filter: "/rivo/genre/drama" },
  { title: "Family", filter: "/rivo/genre/family" },
  { title: "Fantasy", filter: "/rivo/genre/fantasy" },
  { title: "History", filter: "/rivo/genre/history" },
  { title: "Horror", filter: "/rivo/genre/horror" },
  { title: "Kids", filter: "/rivo/genre/kids" },
  { title: "Music", filter: "/rivo/genre/music" },
  { title: "Mystery", filter: "/rivo/genre/mystery" },
  { title: "Romance", filter: "/rivo/genre/romance" },
  { title: "Sci-Fi", filter: "/rivo/genre/sci-fi" },
  { title: "Thriller", filter: "/rivo/genre/thriller" },
  { title: "War", filter: "/rivo/genre/war" },
  { title: "Western", filter: "/rivo/genre/western" },
];
