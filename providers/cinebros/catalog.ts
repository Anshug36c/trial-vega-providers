// CineBros — home-screen catalog rows.
//
// The `filter` strings are opaque keys understood by posts.ts,
// which maps each key onto TMDB-direct shelves (verified
// live 2026-12-21; the site's own SSR search pages mirror
// TMDB discover params).

export const catalog = [
  { title: "Trending Movies", filter: "/cinebros/trending-movies" },
  { title: "Popular Movies", filter: "/cinebros/popular-movies" },
  { title: "Top Rated Movies", filter: "/cinebros/toprated-movies" },
  { title: "New Movies", filter: "/cinebros/new-movies" },
  { title: "Trending TV Shows", filter: "/cinebros/trending-tv" },
  { title: "Popular TV Shows", filter: "/cinebros/popular-tv" },
  { title: "Top Rated TV Shows", filter: "/cinebros/toprated-tv" },
  { title: "Anime", filter: "/cinebros/anime" },
];

// Genre shelves (TMDB genre IDs per type; slug -> [movie, tv]).
export const genres = [
  { title: "Action", filter: "/cinebros/genre/action" },
  { title: "Adventure", filter: "/cinebros/genre/adventure" },
  { title: "Animation", filter: "/cinebros/genre/animation" },
  { title: "Comedy", filter: "/cinebros/genre/comedy" },
  { title: "Crime", filter: "/cinebros/genre/crime" },
  { title: "Documentary", filter: "/cinebros/genre/documentary" },
  { title: "Drama", filter: "/cinebros/genre/drama" },
  { title: "Family", filter: "/cinebros/genre/family" },
  { title: "Fantasy", filter: "/cinebros/genre/fantasy" },
  { title: "History", filter: "/cinebros/genre/history" },
  { title: "Horror", filter: "/cinebros/genre/horror" },
  { title: "Kids", filter: "/cinebros/genre/kids" },
  { title: "Music", filter: "/cinebros/genre/music" },
  { title: "Mystery", filter: "/cinebros/genre/mystery" },
  { title: "Romance", filter: "/cinebros/genre/romance" },
  { title: "Sci-Fi", filter: "/cinebros/genre/sci-fi" },
  { title: "Thriller", filter: "/cinebros/genre/thriller" },
  { title: "War", filter: "/cinebros/genre/war" },
  { title: "Western", filter: "/cinebros/genre/western" },
];
