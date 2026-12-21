// ZXCStream — home-screen catalog rows.
//
// The `filter` strings are opaque keys understood by posts.ts,
// which maps each key onto TMDB-direct shelves (verified
// live 2026-12-21; the site's own SSR search pages mirror
// TMDB discover params).

export const catalog = [
  { title: "Trending Movies", filter: "/zxcstream/trending-movies" },
  { title: "Popular Movies", filter: "/zxcstream/popular-movies" },
  { title: "Top Rated Movies", filter: "/zxcstream/toprated-movies" },
  { title: "New Movies", filter: "/zxcstream/new-movies" },
  { title: "Trending TV Shows", filter: "/zxcstream/trending-tv" },
  { title: "Popular TV Shows", filter: "/zxcstream/popular-tv" },
  { title: "Top Rated TV Shows", filter: "/zxcstream/toprated-tv" },
  { title: "Anime", filter: "/zxcstream/anime" },
];

// Genre shelves (TMDB genre IDs per type; slug -> [movie, tv]).
export const genres = [
  { title: "Action", filter: "/zxcstream/genre/action" },
  { title: "Adventure", filter: "/zxcstream/genre/adventure" },
  { title: "Animation", filter: "/zxcstream/genre/animation" },
  { title: "Comedy", filter: "/zxcstream/genre/comedy" },
  { title: "Crime", filter: "/zxcstream/genre/crime" },
  { title: "Documentary", filter: "/zxcstream/genre/documentary" },
  { title: "Drama", filter: "/zxcstream/genre/drama" },
  { title: "Family", filter: "/zxcstream/genre/family" },
  { title: "Fantasy", filter: "/zxcstream/genre/fantasy" },
  { title: "History", filter: "/zxcstream/genre/history" },
  { title: "Horror", filter: "/zxcstream/genre/horror" },
  { title: "Kids", filter: "/zxcstream/genre/kids" },
  { title: "Music", filter: "/zxcstream/genre/music" },
  { title: "Mystery", filter: "/zxcstream/genre/mystery" },
  { title: "Romance", filter: "/zxcstream/genre/romance" },
  { title: "Sci-Fi", filter: "/zxcstream/genre/sci-fi" },
  { title: "Thriller", filter: "/zxcstream/genre/thriller" },
  { title: "War", filter: "/zxcstream/genre/war" },
  { title: "Western", filter: "/zxcstream/genre/western" },
];
