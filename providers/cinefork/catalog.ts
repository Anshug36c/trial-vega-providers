// Cinefork — home-screen catalog rows.
//
// The `filter` strings are opaque keys understood by posts.ts,
// which maps each key onto TMDB-direct shelves (verified
// live 2026-12-21; the site's own SSR search pages mirror
// TMDB discover params).

export const catalog = [
  { title: "Trending Movies", filter: "/cinefork/trending-movies" },
  { title: "Popular Movies", filter: "/cinefork/popular-movies" },
  { title: "Top Rated Movies", filter: "/cinefork/toprated-movies" },
  { title: "New Movies", filter: "/cinefork/new-movies" },
  { title: "Trending TV Shows", filter: "/cinefork/trending-tv" },
  { title: "Popular TV Shows", filter: "/cinefork/popular-tv" },
  { title: "Top Rated TV Shows", filter: "/cinefork/toprated-tv" },
  { title: "Anime", filter: "/cinefork/anime" },
];

// Genre shelves (TMDB genre IDs per type; slug -> [movie, tv]).
export const genres = [
  { title: "Action", filter: "/cinefork/genre/action" },
  { title: "Adventure", filter: "/cinefork/genre/adventure" },
  { title: "Animation", filter: "/cinefork/genre/animation" },
  { title: "Comedy", filter: "/cinefork/genre/comedy" },
  { title: "Crime", filter: "/cinefork/genre/crime" },
  { title: "Documentary", filter: "/cinefork/genre/documentary" },
  { title: "Drama", filter: "/cinefork/genre/drama" },
  { title: "Family", filter: "/cinefork/genre/family" },
  { title: "Fantasy", filter: "/cinefork/genre/fantasy" },
  { title: "History", filter: "/cinefork/genre/history" },
  { title: "Horror", filter: "/cinefork/genre/horror" },
  { title: "Kids", filter: "/cinefork/genre/kids" },
  { title: "Music", filter: "/cinefork/genre/music" },
  { title: "Mystery", filter: "/cinefork/genre/mystery" },
  { title: "Romance", filter: "/cinefork/genre/romance" },
  { title: "Sci-Fi", filter: "/cinefork/genre/sci-fi" },
  { title: "Thriller", filter: "/cinefork/genre/thriller" },
  { title: "War", filter: "/cinefork/genre/war" },
  { title: "Western", filter: "/cinefork/genre/western" },
];
