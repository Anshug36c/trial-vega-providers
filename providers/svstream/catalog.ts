// SvStream — home-screen catalog rows.
//
// The `filter` strings are opaque keys understood by posts.ts,
// which maps each key onto TMDB-direct shelves (verified
// live 2026-12-21; the site's own SSR search pages mirror
// TMDB discover params).

export const catalog = [
  { title: "Trending Movies", filter: "/svstream/trending-movies" },
  { title: "Popular Movies", filter: "/svstream/popular-movies" },
  { title: "Top Rated Movies", filter: "/svstream/toprated-movies" },
  { title: "New Movies", filter: "/svstream/new-movies" },
  { title: "Trending TV Shows", filter: "/svstream/trending-tv" },
  { title: "Popular TV Shows", filter: "/svstream/popular-tv" },
  { title: "Top Rated TV Shows", filter: "/svstream/toprated-tv" },
  { title: "Anime", filter: "/svstream/anime" },
];

// Genre shelves (TMDB genre IDs per type; slug -> [movie, tv]).
export const genres = [
  { title: "Action", filter: "/svstream/genre/action" },
  { title: "Adventure", filter: "/svstream/genre/adventure" },
  { title: "Animation", filter: "/svstream/genre/animation" },
  { title: "Comedy", filter: "/svstream/genre/comedy" },
  { title: "Crime", filter: "/svstream/genre/crime" },
  { title: "Documentary", filter: "/svstream/genre/documentary" },
  { title: "Drama", filter: "/svstream/genre/drama" },
  { title: "Family", filter: "/svstream/genre/family" },
  { title: "Fantasy", filter: "/svstream/genre/fantasy" },
  { title: "History", filter: "/svstream/genre/history" },
  { title: "Horror", filter: "/svstream/genre/horror" },
  { title: "Kids", filter: "/svstream/genre/kids" },
  { title: "Music", filter: "/svstream/genre/music" },
  { title: "Mystery", filter: "/svstream/genre/mystery" },
  { title: "Romance", filter: "/svstream/genre/romance" },
  { title: "Sci-Fi", filter: "/svstream/genre/sci-fi" },
  { title: "Thriller", filter: "/svstream/genre/thriller" },
  { title: "War", filter: "/svstream/genre/war" },
  { title: "Western", filter: "/svstream/genre/western" },
];
