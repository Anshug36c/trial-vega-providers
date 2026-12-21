// Cyneva — home-screen catalog rows.
//
// The `filter` strings are opaque keys understood by posts.ts,
// which maps each key onto TMDB-direct shelves (verified
// live 2026-12-21; the site's own SSR search pages mirror
// TMDB discover params).

export const catalog = [
  { title: "Trending Movies", filter: "/cyneva/trending-movies" },
  { title: "Popular Movies", filter: "/cyneva/popular-movies" },
  { title: "Top Rated Movies", filter: "/cyneva/toprated-movies" },
  { title: "New Movies", filter: "/cyneva/new-movies" },
  { title: "Trending TV Shows", filter: "/cyneva/trending-tv" },
  { title: "Popular TV Shows", filter: "/cyneva/popular-tv" },
  { title: "Top Rated TV Shows", filter: "/cyneva/toprated-tv" },
  { title: "Anime", filter: "/cyneva/anime" },
];

// Genre shelves (TMDB genre IDs per type; slug -> [movie, tv]).
export const genres = [
  { title: "Action", filter: "/cyneva/genre/action" },
  { title: "Adventure", filter: "/cyneva/genre/adventure" },
  { title: "Animation", filter: "/cyneva/genre/animation" },
  { title: "Comedy", filter: "/cyneva/genre/comedy" },
  { title: "Crime", filter: "/cyneva/genre/crime" },
  { title: "Documentary", filter: "/cyneva/genre/documentary" },
  { title: "Drama", filter: "/cyneva/genre/drama" },
  { title: "Family", filter: "/cyneva/genre/family" },
  { title: "Fantasy", filter: "/cyneva/genre/fantasy" },
  { title: "History", filter: "/cyneva/genre/history" },
  { title: "Horror", filter: "/cyneva/genre/horror" },
  { title: "Kids", filter: "/cyneva/genre/kids" },
  { title: "Music", filter: "/cyneva/genre/music" },
  { title: "Mystery", filter: "/cyneva/genre/mystery" },
  { title: "Romance", filter: "/cyneva/genre/romance" },
  { title: "Sci-Fi", filter: "/cyneva/genre/sci-fi" },
  { title: "Thriller", filter: "/cyneva/genre/thriller" },
  { title: "War", filter: "/cyneva/genre/war" },
  { title: "Western", filter: "/cyneva/genre/western" },
];
