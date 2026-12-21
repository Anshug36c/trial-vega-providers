// MoanaTV — home-screen catalog rows.
//
// The `filter` strings are opaque keys understood by posts.ts,
// which maps each key onto the site TMDB proxy
// (https://stream.lfmx.app/api/tmdb?path=...; verified live
// 2026-12-21).

export const catalog = [
  { title: "Trending Movies", filter: "/moanatv/trending-movies" },
  { title: "Popular Movies", filter: "/moanatv/popular-movies" },
  { title: "Top Rated Movies", filter: "/moanatv/toprated-movies" },
  { title: "New Movies", filter: "/moanatv/new-movies" },
  { title: "Trending TV Shows", filter: "/moanatv/trending-tv" },
  { title: "Popular TV Shows", filter: "/moanatv/popular-tv" },
  { title: "Top Rated TV Shows", filter: "/moanatv/toprated-tv" },
  { title: "Anime", filter: "/moanatv/anime" },
];

// Genre shelves (TMDB genre IDs per type; slug -> [movie, tv]).
export const genres = [
  { title: "Action", filter: "/moanatv/genre/action" },
  { title: "Adventure", filter: "/moanatv/genre/adventure" },
  { title: "Animation", filter: "/moanatv/genre/animation" },
  { title: "Comedy", filter: "/moanatv/genre/comedy" },
  { title: "Crime", filter: "/moanatv/genre/crime" },
  { title: "Documentary", filter: "/moanatv/genre/documentary" },
  { title: "Drama", filter: "/moanatv/genre/drama" },
  { title: "Family", filter: "/moanatv/genre/family" },
  { title: "Fantasy", filter: "/moanatv/genre/fantasy" },
  { title: "History", filter: "/moanatv/genre/history" },
  { title: "Horror", filter: "/moanatv/genre/horror" },
  { title: "Kids", filter: "/moanatv/genre/kids" },
  { title: "Music", filter: "/moanatv/genre/music" },
  { title: "Mystery", filter: "/moanatv/genre/mystery" },
  { title: "Romance", filter: "/moanatv/genre/romance" },
  { title: "Sci-Fi", filter: "/moanatv/genre/sci-fi" },
  { title: "Thriller", filter: "/moanatv/genre/thriller" },
  { title: "War", filter: "/moanatv/genre/war" },
  { title: "Western", filter: "/moanatv/genre/western" },
];
