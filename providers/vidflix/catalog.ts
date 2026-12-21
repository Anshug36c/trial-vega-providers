// VidFlix — home-screen catalog rows.
//
// The `filter` strings are opaque keys understood by posts.ts,
// which maps each key onto TMDB-direct shelves (verified
// live 2026-12-21; the site's own SSR search pages mirror
// TMDB discover params).

export const catalog = [
  { title: "Trending Movies", filter: "/vidflix/trending-movies" },
  { title: "Popular Movies", filter: "/vidflix/popular-movies" },
  { title: "Top Rated Movies", filter: "/vidflix/toprated-movies" },
  { title: "New Movies", filter: "/vidflix/new-movies" },
  { title: "Trending TV Shows", filter: "/vidflix/trending-tv" },
  { title: "Popular TV Shows", filter: "/vidflix/popular-tv" },
  { title: "Top Rated TV Shows", filter: "/vidflix/toprated-tv" },
  { title: "Anime", filter: "/vidflix/anime" },
];

// Genre shelves (TMDB genre IDs per type; slug -> [movie, tv]).
export const genres = [
  { title: "Action", filter: "/vidflix/genre/action" },
  { title: "Adventure", filter: "/vidflix/genre/adventure" },
  { title: "Animation", filter: "/vidflix/genre/animation" },
  { title: "Comedy", filter: "/vidflix/genre/comedy" },
  { title: "Crime", filter: "/vidflix/genre/crime" },
  { title: "Documentary", filter: "/vidflix/genre/documentary" },
  { title: "Drama", filter: "/vidflix/genre/drama" },
  { title: "Family", filter: "/vidflix/genre/family" },
  { title: "Fantasy", filter: "/vidflix/genre/fantasy" },
  { title: "History", filter: "/vidflix/genre/history" },
  { title: "Horror", filter: "/vidflix/genre/horror" },
  { title: "Kids", filter: "/vidflix/genre/kids" },
  { title: "Music", filter: "/vidflix/genre/music" },
  { title: "Mystery", filter: "/vidflix/genre/mystery" },
  { title: "Romance", filter: "/vidflix/genre/romance" },
  { title: "Sci-Fi", filter: "/vidflix/genre/sci-fi" },
  { title: "Thriller", filter: "/vidflix/genre/thriller" },
  { title: "War", filter: "/vidflix/genre/war" },
  { title: "Western", filter: "/vidflix/genre/western" },
];
