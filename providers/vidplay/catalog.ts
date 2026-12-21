// VidPlay — home-screen catalog rows.
//
// The `filter` strings are opaque keys understood by posts.ts,
// which maps each key onto TMDB-direct shelves (verified
// live 2026-12-21; the site's own SSR search pages mirror
// TMDB discover params).

export const catalog = [
  { title: "Trending Movies", filter: "/vidplay/trending-movies" },
  { title: "Popular Movies", filter: "/vidplay/popular-movies" },
  { title: "Top Rated Movies", filter: "/vidplay/toprated-movies" },
  { title: "New Movies", filter: "/vidplay/new-movies" },
  { title: "Trending TV Shows", filter: "/vidplay/trending-tv" },
  { title: "Popular TV Shows", filter: "/vidplay/popular-tv" },
  { title: "Top Rated TV Shows", filter: "/vidplay/toprated-tv" },
  { title: "Anime", filter: "/vidplay/anime" },
];

// Genre shelves (TMDB genre IDs per type; slug -> [movie, tv]).
export const genres = [
  { title: "Action", filter: "/vidplay/genre/action" },
  { title: "Adventure", filter: "/vidplay/genre/adventure" },
  { title: "Animation", filter: "/vidplay/genre/animation" },
  { title: "Comedy", filter: "/vidplay/genre/comedy" },
  { title: "Crime", filter: "/vidplay/genre/crime" },
  { title: "Documentary", filter: "/vidplay/genre/documentary" },
  { title: "Drama", filter: "/vidplay/genre/drama" },
  { title: "Family", filter: "/vidplay/genre/family" },
  { title: "Fantasy", filter: "/vidplay/genre/fantasy" },
  { title: "History", filter: "/vidplay/genre/history" },
  { title: "Horror", filter: "/vidplay/genre/horror" },
  { title: "Kids", filter: "/vidplay/genre/kids" },
  { title: "Music", filter: "/vidplay/genre/music" },
  { title: "Mystery", filter: "/vidplay/genre/mystery" },
  { title: "Romance", filter: "/vidplay/genre/romance" },
  { title: "Sci-Fi", filter: "/vidplay/genre/sci-fi" },
  { title: "Thriller", filter: "/vidplay/genre/thriller" },
  { title: "War", filter: "/vidplay/genre/war" },
  { title: "Western", filter: "/vidplay/genre/western" },
];
