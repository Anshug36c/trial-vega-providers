// Watched — home-screen catalog rows.
//
// The `filter` strings are opaque keys understood by posts.ts,
// which maps each key onto the site's /movies and /shows
// server actions (or its home-page rows) — verified live
// 2026-12-21.

export const catalog = [
  { title: "Trending Movies", filter: "/watched/trending-movies" },
  { title: "Popular Movies", filter: "/watched/popular-movies" },
  { title: "Top Rated Movies", filter: "/watched/toprated-movies" },
  { title: "New Movies", filter: "/watched/new-movies" },
  { title: "Trending TV Shows", filter: "/watched/trending-tv" },
  { title: "Popular TV Shows", filter: "/watched/popular-tv" },
  { title: "Top Rated TV Shows", filter: "/watched/toprated-tv" },
  { title: "Anime", filter: "/watched/anime" },
];

// Genre shelves (TMDB genre IDs per type; slug -> [movie, tv]).
export const genres = [
  { title: "Action", filter: "/watched/genre/action" },
  { title: "Adventure", filter: "/watched/genre/adventure" },
  { title: "Animation", filter: "/watched/genre/animation" },
  { title: "Comedy", filter: "/watched/genre/comedy" },
  { title: "Crime", filter: "/watched/genre/crime" },
  { title: "Documentary", filter: "/watched/genre/documentary" },
  { title: "Drama", filter: "/watched/genre/drama" },
  { title: "Family", filter: "/watched/genre/family" },
  { title: "Fantasy", filter: "/watched/genre/fantasy" },
  { title: "History", filter: "/watched/genre/history" },
  { title: "Horror", filter: "/watched/genre/horror" },
  { title: "Kids", filter: "/watched/genre/kids" },
  { title: "Music", filter: "/watched/genre/music" },
  { title: "Mystery", filter: "/watched/genre/mystery" },
  { title: "Romance", filter: "/watched/genre/romance" },
  { title: "Sci-Fi", filter: "/watched/genre/sci-fi" },
  { title: "Thriller", filter: "/watched/genre/thriller" },
  { title: "War", filter: "/watched/genre/war" },
  { title: "Western", filter: "/watched/genre/western" },
];
