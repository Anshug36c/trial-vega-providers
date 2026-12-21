// Nxsha — home-screen catalog rows.
//
// The `filter` strings are opaque keys understood by posts.ts,
// which maps each key onto TMDB-direct shelves (verified
// live 2026-12-21; the site's own SSR search pages mirror
// TMDB discover params).

export const catalog = [
  { title: "Trending Movies", filter: "/nxsha/trending-movies" },
  { title: "Popular Movies", filter: "/nxsha/popular-movies" },
  { title: "Top Rated Movies", filter: "/nxsha/toprated-movies" },
  { title: "New Movies", filter: "/nxsha/new-movies" },
  { title: "Trending TV Shows", filter: "/nxsha/trending-tv" },
  { title: "Popular TV Shows", filter: "/nxsha/popular-tv" },
  { title: "Top Rated TV Shows", filter: "/nxsha/toprated-tv" },
  { title: "Anime", filter: "/nxsha/anime" },
];

// Genre shelves (TMDB genre IDs per type; slug -> [movie, tv]).
export const genres = [
  { title: "Action", filter: "/nxsha/genre/action" },
  { title: "Adventure", filter: "/nxsha/genre/adventure" },
  { title: "Animation", filter: "/nxsha/genre/animation" },
  { title: "Comedy", filter: "/nxsha/genre/comedy" },
  { title: "Crime", filter: "/nxsha/genre/crime" },
  { title: "Documentary", filter: "/nxsha/genre/documentary" },
  { title: "Drama", filter: "/nxsha/genre/drama" },
  { title: "Family", filter: "/nxsha/genre/family" },
  { title: "Fantasy", filter: "/nxsha/genre/fantasy" },
  { title: "History", filter: "/nxsha/genre/history" },
  { title: "Horror", filter: "/nxsha/genre/horror" },
  { title: "Kids", filter: "/nxsha/genre/kids" },
  { title: "Music", filter: "/nxsha/genre/music" },
  { title: "Mystery", filter: "/nxsha/genre/mystery" },
  { title: "Romance", filter: "/nxsha/genre/romance" },
  { title: "Sci-Fi", filter: "/nxsha/genre/sci-fi" },
  { title: "Thriller", filter: "/nxsha/genre/thriller" },
  { title: "War", filter: "/nxsha/genre/war" },
  { title: "Western", filter: "/nxsha/genre/western" },
];
