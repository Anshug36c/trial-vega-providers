// FlixHeaven — home-screen catalog rows.
//
// The `filter` strings are opaque keys understood by posts.ts,
// which maps each key onto TMDB-direct shelves (verified
// live 2026-12-21; the site's own SSR search pages mirror
// TMDB discover params).

export const catalog = [
  { title: "Trending Movies", filter: "/flixheaven/trending-movies" },
  { title: "Popular Movies", filter: "/flixheaven/popular-movies" },
  { title: "Top Rated Movies", filter: "/flixheaven/toprated-movies" },
  { title: "New Movies", filter: "/flixheaven/new-movies" },
  { title: "Trending TV Shows", filter: "/flixheaven/trending-tv" },
  { title: "Popular TV Shows", filter: "/flixheaven/popular-tv" },
  { title: "Top Rated TV Shows", filter: "/flixheaven/toprated-tv" },
  { title: "Anime", filter: "/flixheaven/anime" },
];

// Genre shelves (TMDB genre IDs per type; slug -> [movie, tv]).
export const genres = [
  { title: "Action", filter: "/flixheaven/genre/action" },
  { title: "Adventure", filter: "/flixheaven/genre/adventure" },
  { title: "Animation", filter: "/flixheaven/genre/animation" },
  { title: "Comedy", filter: "/flixheaven/genre/comedy" },
  { title: "Crime", filter: "/flixheaven/genre/crime" },
  { title: "Documentary", filter: "/flixheaven/genre/documentary" },
  { title: "Drama", filter: "/flixheaven/genre/drama" },
  { title: "Family", filter: "/flixheaven/genre/family" },
  { title: "Fantasy", filter: "/flixheaven/genre/fantasy" },
  { title: "History", filter: "/flixheaven/genre/history" },
  { title: "Horror", filter: "/flixheaven/genre/horror" },
  { title: "Kids", filter: "/flixheaven/genre/kids" },
  { title: "Music", filter: "/flixheaven/genre/music" },
  { title: "Mystery", filter: "/flixheaven/genre/mystery" },
  { title: "Romance", filter: "/flixheaven/genre/romance" },
  { title: "Sci-Fi", filter: "/flixheaven/genre/sci-fi" },
  { title: "Thriller", filter: "/flixheaven/genre/thriller" },
  { title: "War", filter: "/flixheaven/genre/war" },
  { title: "Western", filter: "/flixheaven/genre/western" },
];
