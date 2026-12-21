// WolfTV — home-screen catalog rows.
//
// The `filter` strings are opaque keys understood by posts.ts,
// which maps each key onto TMDB-direct shelves (verified
// live 2026-12-21; the site's own SSR search pages mirror
// TMDB discover params).

export const catalog = [
  { title: "Trending Movies", filter: "/wolftv/trending-movies" },
  { title: "Popular Movies", filter: "/wolftv/popular-movies" },
  { title: "Top Rated Movies", filter: "/wolftv/toprated-movies" },
  { title: "New Movies", filter: "/wolftv/new-movies" },
  { title: "Trending TV Shows", filter: "/wolftv/trending-tv" },
  { title: "Popular TV Shows", filter: "/wolftv/popular-tv" },
  { title: "Top Rated TV Shows", filter: "/wolftv/toprated-tv" },
  { title: "Anime", filter: "/wolftv/anime" },
];

// Genre shelves (TMDB genre IDs per type; slug -> [movie, tv]).
export const genres = [
  { title: "Action", filter: "/wolftv/genre/action" },
  { title: "Adventure", filter: "/wolftv/genre/adventure" },
  { title: "Animation", filter: "/wolftv/genre/animation" },
  { title: "Comedy", filter: "/wolftv/genre/comedy" },
  { title: "Crime", filter: "/wolftv/genre/crime" },
  { title: "Documentary", filter: "/wolftv/genre/documentary" },
  { title: "Drama", filter: "/wolftv/genre/drama" },
  { title: "Family", filter: "/wolftv/genre/family" },
  { title: "Fantasy", filter: "/wolftv/genre/fantasy" },
  { title: "History", filter: "/wolftv/genre/history" },
  { title: "Horror", filter: "/wolftv/genre/horror" },
  { title: "Kids", filter: "/wolftv/genre/kids" },
  { title: "Music", filter: "/wolftv/genre/music" },
  { title: "Mystery", filter: "/wolftv/genre/mystery" },
  { title: "Romance", filter: "/wolftv/genre/romance" },
  { title: "Sci-Fi", filter: "/wolftv/genre/sci-fi" },
  { title: "Thriller", filter: "/wolftv/genre/thriller" },
  { title: "War", filter: "/wolftv/genre/war" },
  { title: "Western", filter: "/wolftv/genre/western" },
];
