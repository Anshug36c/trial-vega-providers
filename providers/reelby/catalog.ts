// Reelby — home-screen catalog rows.
//
// The `filter` strings are opaque keys understood by posts.ts,
// which maps each key onto TMDB-direct shelves (verified
// live 2026-12-21; the site's own SSR search pages mirror
// TMDB discover params).

export const catalog = [
  { title: "Trending Movies", filter: "/reelby/trending-movies" },
  { title: "Popular Movies", filter: "/reelby/popular-movies" },
  { title: "Top Rated Movies", filter: "/reelby/toprated-movies" },
  { title: "New Movies", filter: "/reelby/new-movies" },
  { title: "Trending TV Shows", filter: "/reelby/trending-tv" },
  { title: "Popular TV Shows", filter: "/reelby/popular-tv" },
  { title: "Top Rated TV Shows", filter: "/reelby/toprated-tv" },
  { title: "Anime", filter: "/reelby/anime" },
];

// Genre shelves (TMDB genre IDs per type; slug -> [movie, tv]).
export const genres = [
  { title: "Action", filter: "/reelby/genre/action" },
  { title: "Adventure", filter: "/reelby/genre/adventure" },
  { title: "Animation", filter: "/reelby/genre/animation" },
  { title: "Comedy", filter: "/reelby/genre/comedy" },
  { title: "Crime", filter: "/reelby/genre/crime" },
  { title: "Documentary", filter: "/reelby/genre/documentary" },
  { title: "Drama", filter: "/reelby/genre/drama" },
  { title: "Family", filter: "/reelby/genre/family" },
  { title: "Fantasy", filter: "/reelby/genre/fantasy" },
  { title: "History", filter: "/reelby/genre/history" },
  { title: "Horror", filter: "/reelby/genre/horror" },
  { title: "Kids", filter: "/reelby/genre/kids" },
  { title: "Music", filter: "/reelby/genre/music" },
  { title: "Mystery", filter: "/reelby/genre/mystery" },
  { title: "Romance", filter: "/reelby/genre/romance" },
  { title: "Sci-Fi", filter: "/reelby/genre/sci-fi" },
  { title: "Thriller", filter: "/reelby/genre/thriller" },
  { title: "War", filter: "/reelby/genre/war" },
  { title: "Western", filter: "/reelby/genre/western" },
];
