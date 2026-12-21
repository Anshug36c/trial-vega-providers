// Hexa — home-screen catalog rows.
//
// The `filter` strings are opaque keys understood by posts.ts,
// which maps each key onto TMDB-direct shelves (verified
// live 2026-12-21; the site's own SSR search pages mirror
// TMDB discover params).

export const catalog = [
  { title: "Trending Movies", filter: "/hexa/trending-movies" },
  { title: "Popular Movies", filter: "/hexa/popular-movies" },
  { title: "Top Rated Movies", filter: "/hexa/toprated-movies" },
  { title: "New Movies", filter: "/hexa/new-movies" },
  { title: "Trending TV Shows", filter: "/hexa/trending-tv" },
  { title: "Popular TV Shows", filter: "/hexa/popular-tv" },
  { title: "Top Rated TV Shows", filter: "/hexa/toprated-tv" },
  { title: "Anime", filter: "/hexa/anime" },
];

// Genre shelves (TMDB genre IDs per type; slug -> [movie, tv]).
export const genres = [
  { title: "Action", filter: "/hexa/genre/action" },
  { title: "Adventure", filter: "/hexa/genre/adventure" },
  { title: "Animation", filter: "/hexa/genre/animation" },
  { title: "Comedy", filter: "/hexa/genre/comedy" },
  { title: "Crime", filter: "/hexa/genre/crime" },
  { title: "Documentary", filter: "/hexa/genre/documentary" },
  { title: "Drama", filter: "/hexa/genre/drama" },
  { title: "Family", filter: "/hexa/genre/family" },
  { title: "Fantasy", filter: "/hexa/genre/fantasy" },
  { title: "History", filter: "/hexa/genre/history" },
  { title: "Horror", filter: "/hexa/genre/horror" },
  { title: "Kids", filter: "/hexa/genre/kids" },
  { title: "Music", filter: "/hexa/genre/music" },
  { title: "Mystery", filter: "/hexa/genre/mystery" },
  { title: "Romance", filter: "/hexa/genre/romance" },
  { title: "Sci-Fi", filter: "/hexa/genre/sci-fi" },
  { title: "Thriller", filter: "/hexa/genre/thriller" },
  { title: "War", filter: "/hexa/genre/war" },
  { title: "Western", filter: "/hexa/genre/western" },
];
