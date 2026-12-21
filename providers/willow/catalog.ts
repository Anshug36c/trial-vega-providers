// Willow — home-screen catalog rows.
//
// The `filter` strings are opaque keys understood by posts.ts,
// which maps each key onto TMDB-direct shelves (verified
// live 2026-12-21; the site's own SSR search pages mirror
// TMDB discover params).

export const catalog = [
  { title: "Trending Movies", filter: "/willow/trending-movies" },
  { title: "Popular Movies", filter: "/willow/popular-movies" },
  { title: "Top Rated Movies", filter: "/willow/toprated-movies" },
  { title: "New Movies", filter: "/willow/new-movies" },
  { title: "Trending TV Shows", filter: "/willow/trending-tv" },
  { title: "Popular TV Shows", filter: "/willow/popular-tv" },
  { title: "Top Rated TV Shows", filter: "/willow/toprated-tv" },
  { title: "Anime", filter: "/willow/anime" },
];

// Genre shelves (TMDB genre IDs per type; slug -> [movie, tv]).
export const genres = [
  { title: "Action", filter: "/willow/genre/action" },
  { title: "Adventure", filter: "/willow/genre/adventure" },
  { title: "Animation", filter: "/willow/genre/animation" },
  { title: "Comedy", filter: "/willow/genre/comedy" },
  { title: "Crime", filter: "/willow/genre/crime" },
  { title: "Documentary", filter: "/willow/genre/documentary" },
  { title: "Drama", filter: "/willow/genre/drama" },
  { title: "Family", filter: "/willow/genre/family" },
  { title: "Fantasy", filter: "/willow/genre/fantasy" },
  { title: "History", filter: "/willow/genre/history" },
  { title: "Horror", filter: "/willow/genre/horror" },
  { title: "Kids", filter: "/willow/genre/kids" },
  { title: "Music", filter: "/willow/genre/music" },
  { title: "Mystery", filter: "/willow/genre/mystery" },
  { title: "Romance", filter: "/willow/genre/romance" },
  { title: "Sci-Fi", filter: "/willow/genre/sci-fi" },
  { title: "Thriller", filter: "/willow/genre/thriller" },
  { title: "War", filter: "/willow/genre/war" },
  { title: "Western", filter: "/willow/genre/western" },
];
