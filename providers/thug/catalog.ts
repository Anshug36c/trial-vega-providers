// ThugTV — home-screen catalog rows.
//
// The `filter` strings are opaque keys understood by posts.ts,
// which maps each key onto TMDB-direct shelves (verified
// live 2026-12-21; the site's own SSR search pages mirror
// TMDB discover params).

export const catalog = [
  { title: "Trending Movies", filter: "/thug/trending-movies" },
  { title: "Popular Movies", filter: "/thug/popular-movies" },
  { title: "Top Rated Movies", filter: "/thug/toprated-movies" },
  { title: "New Movies", filter: "/thug/new-movies" },
  { title: "Trending TV Shows", filter: "/thug/trending-tv" },
  { title: "Popular TV Shows", filter: "/thug/popular-tv" },
  { title: "Top Rated TV Shows", filter: "/thug/toprated-tv" },
  { title: "Anime", filter: "/thug/anime" },
];

// Genre shelves (TMDB genre IDs per type; slug -> [movie, tv]).
export const genres = [
  { title: "Action", filter: "/thug/genre/action" },
  { title: "Adventure", filter: "/thug/genre/adventure" },
  { title: "Animation", filter: "/thug/genre/animation" },
  { title: "Comedy", filter: "/thug/genre/comedy" },
  { title: "Crime", filter: "/thug/genre/crime" },
  { title: "Documentary", filter: "/thug/genre/documentary" },
  { title: "Drama", filter: "/thug/genre/drama" },
  { title: "Family", filter: "/thug/genre/family" },
  { title: "Fantasy", filter: "/thug/genre/fantasy" },
  { title: "History", filter: "/thug/genre/history" },
  { title: "Horror", filter: "/thug/genre/horror" },
  { title: "Kids", filter: "/thug/genre/kids" },
  { title: "Music", filter: "/thug/genre/music" },
  { title: "Mystery", filter: "/thug/genre/mystery" },
  { title: "Romance", filter: "/thug/genre/romance" },
  { title: "Sci-Fi", filter: "/thug/genre/sci-fi" },
  { title: "Thriller", filter: "/thug/genre/thriller" },
  { title: "War", filter: "/thug/genre/war" },
  { title: "Western", filter: "/thug/genre/western" },
];
