// MovieNerds — home-screen catalog rows.
//
// The `filter` strings are opaque keys understood by posts.ts,
// which maps each key onto TMDB-direct shelves (verified
// live 2026-12-21; the site's own SSR search pages mirror
// TMDB discover params).

export const catalog = [
  { title: "Trending Movies", filter: "/movieners/trending-movies" },
  { title: "Popular Movies", filter: "/movieners/popular-movies" },
  { title: "Top Rated Movies", filter: "/movieners/toprated-movies" },
  { title: "New Movies", filter: "/movieners/new-movies" },
  { title: "Trending TV Shows", filter: "/movieners/trending-tv" },
  { title: "Popular TV Shows", filter: "/movieners/popular-tv" },
  { title: "Top Rated TV Shows", filter: "/movieners/toprated-tv" },
  { title: "Anime", filter: "/movieners/anime" },
];

// Genre shelves (TMDB genre IDs per type; slug -> [movie, tv]).
export const genres = [
  { title: "Action", filter: "/movieners/genre/action" },
  { title: "Adventure", filter: "/movieners/genre/adventure" },
  { title: "Animation", filter: "/movieners/genre/animation" },
  { title: "Comedy", filter: "/movieners/genre/comedy" },
  { title: "Crime", filter: "/movieners/genre/crime" },
  { title: "Documentary", filter: "/movieners/genre/documentary" },
  { title: "Drama", filter: "/movieners/genre/drama" },
  { title: "Family", filter: "/movieners/genre/family" },
  { title: "Fantasy", filter: "/movieners/genre/fantasy" },
  { title: "History", filter: "/movieners/genre/history" },
  { title: "Horror", filter: "/movieners/genre/horror" },
  { title: "Kids", filter: "/movieners/genre/kids" },
  { title: "Music", filter: "/movieners/genre/music" },
  { title: "Mystery", filter: "/movieners/genre/mystery" },
  { title: "Romance", filter: "/movieners/genre/romance" },
  { title: "Sci-Fi", filter: "/movieners/genre/sci-fi" },
  { title: "Thriller", filter: "/movieners/genre/thriller" },
  { title: "War", filter: "/movieners/genre/war" },
  { title: "Western", filter: "/movieners/genre/western" },
];
