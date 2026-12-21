// Cinetaro — home-screen catalog rows.
//
// The `filter` strings are opaque keys understood by posts.ts,
// which maps each key onto TMDB-direct shelves (verified
// live 2026-12-21; the site's own SSR search pages mirror
// TMDB discover params).

export const catalog = [
  { title: "Trending Movies", filter: "/cinetaro/trending-movies" },
  { title: "Popular Movies", filter: "/cinetaro/popular-movies" },
  { title: "Top Rated Movies", filter: "/cinetaro/toprated-movies" },
  { title: "New Movies", filter: "/cinetaro/new-movies" },
  { title: "Trending TV Shows", filter: "/cinetaro/trending-tv" },
  { title: "Popular TV Shows", filter: "/cinetaro/popular-tv" },
  { title: "Top Rated TV Shows", filter: "/cinetaro/toprated-tv" },
  { title: "Anime", filter: "/cinetaro/anime" },
];

// Genre shelves (TMDB genre IDs per type; slug -> [movie, tv]).
export const genres = [
  { title: "Action", filter: "/cinetaro/genre/action" },
  { title: "Adventure", filter: "/cinetaro/genre/adventure" },
  { title: "Animation", filter: "/cinetaro/genre/animation" },
  { title: "Comedy", filter: "/cinetaro/genre/comedy" },
  { title: "Crime", filter: "/cinetaro/genre/crime" },
  { title: "Documentary", filter: "/cinetaro/genre/documentary" },
  { title: "Drama", filter: "/cinetaro/genre/drama" },
  { title: "Family", filter: "/cinetaro/genre/family" },
  { title: "Fantasy", filter: "/cinetaro/genre/fantasy" },
  { title: "History", filter: "/cinetaro/genre/history" },
  { title: "Horror", filter: "/cinetaro/genre/horror" },
  { title: "Kids", filter: "/cinetaro/genre/kids" },
  { title: "Music", filter: "/cinetaro/genre/music" },
  { title: "Mystery", filter: "/cinetaro/genre/mystery" },
  { title: "Romance", filter: "/cinetaro/genre/romance" },
  { title: "Sci-Fi", filter: "/cinetaro/genre/sci-fi" },
  { title: "Thriller", filter: "/cinetaro/genre/thriller" },
  { title: "War", filter: "/cinetaro/genre/war" },
  { title: "Western", filter: "/cinetaro/genre/western" },
];
