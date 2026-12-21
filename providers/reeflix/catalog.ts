// Reeflix — home-screen catalog rows.
//
// The `filter` strings are opaque keys understood by posts.ts,
// which maps each key onto the site's content API shelves
// (verified live 2026-12-21).

export const catalog = [
  { title: "Trending Movies", filter: "/reeflix/trending-movies" },
  { title: "Popular Movies", filter: "/reeflix/popular-movies" },
  { title: "Top Rated Movies", filter: "/reeflix/toprated-movies" },
  { title: "New Movies", filter: "/reeflix/new-movies" },
  { title: "Trending TV Shows", filter: "/reeflix/trending-tv" },
  { title: "Popular TV Shows", filter: "/reeflix/popular-tv" },
  { title: "Top Rated TV Shows", filter: "/reeflix/toprated-tv" },
  { title: "Anime", filter: "/reeflix/anime" },
];

// Genre shelves (TMDB genre IDs per type; slug -> [movie, tv]).
export const genres = [
  { title: "Action", filter: "/reeflix/genre/action" },
  { title: "Adventure", filter: "/reeflix/genre/adventure" },
  { title: "Animation", filter: "/reeflix/genre/animation" },
  { title: "Comedy", filter: "/reeflix/genre/comedy" },
  { title: "Crime", filter: "/reeflix/genre/crime" },
  { title: "Documentary", filter: "/reeflix/genre/documentary" },
  { title: "Drama", filter: "/reeflix/genre/drama" },
  { title: "Family", filter: "/reeflix/genre/family" },
  { title: "Fantasy", filter: "/reeflix/genre/fantasy" },
  { title: "History", filter: "/reeflix/genre/history" },
  { title: "Horror", filter: "/reeflix/genre/horror" },
  { title: "Kids", filter: "/reeflix/genre/kids" },
  { title: "Music", filter: "/reeflix/genre/music" },
  { title: "Mystery", filter: "/reeflix/genre/mystery" },
  { title: "Romance", filter: "/reeflix/genre/romance" },
  { title: "Sci-Fi", filter: "/reeflix/genre/sci-fi" },
  { title: "Thriller", filter: "/reeflix/genre/thriller" },
  { title: "War", filter: "/reeflix/genre/war" },
  { title: "Western", filter: "/reeflix/genre/western" },
];
