// GreyBox — home-screen catalog rows.
//
// The `filter` strings are opaque keys understood by posts.ts,
// which maps each key onto TMDB-direct shelves (verified
// live 2026-12-21; the site's own SSR search pages mirror
// TMDB discover params).

export const catalog = [
  { title: "Trending Movies", filter: "/greybox/trending-movies" },
  { title: "Popular Movies", filter: "/greybox/popular-movies" },
  { title: "Top Rated Movies", filter: "/greybox/toprated-movies" },
  { title: "New Movies", filter: "/greybox/new-movies" },
  { title: "Trending TV Shows", filter: "/greybox/trending-tv" },
  { title: "Popular TV Shows", filter: "/greybox/popular-tv" },
  { title: "Top Rated TV Shows", filter: "/greybox/toprated-tv" },
  { title: "Anime", filter: "/greybox/anime" },
];

// Genre shelves (TMDB genre IDs per type; slug -> [movie, tv]).
export const genres = [
  { title: "Action", filter: "/greybox/genre/action" },
  { title: "Adventure", filter: "/greybox/genre/adventure" },
  { title: "Animation", filter: "/greybox/genre/animation" },
  { title: "Comedy", filter: "/greybox/genre/comedy" },
  { title: "Crime", filter: "/greybox/genre/crime" },
  { title: "Documentary", filter: "/greybox/genre/documentary" },
  { title: "Drama", filter: "/greybox/genre/drama" },
  { title: "Family", filter: "/greybox/genre/family" },
  { title: "Fantasy", filter: "/greybox/genre/fantasy" },
  { title: "History", filter: "/greybox/genre/history" },
  { title: "Horror", filter: "/greybox/genre/horror" },
  { title: "Kids", filter: "/greybox/genre/kids" },
  { title: "Music", filter: "/greybox/genre/music" },
  { title: "Mystery", filter: "/greybox/genre/mystery" },
  { title: "Romance", filter: "/greybox/genre/romance" },
  { title: "Sci-Fi", filter: "/greybox/genre/sci-fi" },
  { title: "Thriller", filter: "/greybox/genre/thriller" },
  { title: "War", filter: "/greybox/genre/war" },
  { title: "Western", filter: "/greybox/genre/western" },
];
