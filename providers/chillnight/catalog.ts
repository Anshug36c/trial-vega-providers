// Chillnight — home-screen catalog rows.
//
// The `filter` strings are opaque keys understood by posts.ts,
// which maps each key onto TMDB-direct shelves (verified
// live 2026-12-21; the site's own SSR search pages mirror
// TMDB discover params).

export const catalog = [
  { title: "Trending Movies", filter: "/chillnight/trending-movies" },
  { title: "Popular Movies", filter: "/chillnight/popular-movies" },
  { title: "Top Rated Movies", filter: "/chillnight/toprated-movies" },
  { title: "New Movies", filter: "/chillnight/new-movies" },
  { title: "Trending TV Shows", filter: "/chillnight/trending-tv" },
  { title: "Popular TV Shows", filter: "/chillnight/popular-tv" },
  { title: "Top Rated TV Shows", filter: "/chillnight/toprated-tv" },
  { title: "Anime", filter: "/chillnight/anime" },
];

// Genre shelves (TMDB genre IDs per type; slug -> [movie, tv]).
export const genres = [
  { title: "Action", filter: "/chillnight/genre/action" },
  { title: "Adventure", filter: "/chillnight/genre/adventure" },
  { title: "Animation", filter: "/chillnight/genre/animation" },
  { title: "Comedy", filter: "/chillnight/genre/comedy" },
  { title: "Crime", filter: "/chillnight/genre/crime" },
  { title: "Documentary", filter: "/chillnight/genre/documentary" },
  { title: "Drama", filter: "/chillnight/genre/drama" },
  { title: "Family", filter: "/chillnight/genre/family" },
  { title: "Fantasy", filter: "/chillnight/genre/fantasy" },
  { title: "History", filter: "/chillnight/genre/history" },
  { title: "Horror", filter: "/chillnight/genre/horror" },
  { title: "Kids", filter: "/chillnight/genre/kids" },
  { title: "Music", filter: "/chillnight/genre/music" },
  { title: "Mystery", filter: "/chillnight/genre/mystery" },
  { title: "Romance", filter: "/chillnight/genre/romance" },
  { title: "Sci-Fi", filter: "/chillnight/genre/sci-fi" },
  { title: "Thriller", filter: "/chillnight/genre/thriller" },
  { title: "War", filter: "/chillnight/genre/war" },
  { title: "Western", filter: "/chillnight/genre/western" },
];
