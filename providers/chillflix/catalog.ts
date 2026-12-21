// Chillflix — home-screen catalog rows.
//
// The `filter` strings are opaque keys understood by posts.ts,
// which maps each key onto the site API
// (https://www.chillflix.lol/api/browse; verified live
// 2026-12-21).

export const catalog = [
  { title: "Trending Movies", filter: "/chillflix/trending-movies" },
  { title: "Popular Movies", filter: "/chillflix/popular-movies" },
  { title: "Top Rated Movies", filter: "/chillflix/toprated-movies" },
  { title: "New Movies", filter: "/chillflix/new-movies" },
  { title: "Trending TV Shows", filter: "/chillflix/trending-tv" },
  { title: "Popular TV Shows", filter: "/chillflix/popular-tv" },
  { title: "Top Rated TV Shows", filter: "/chillflix/toprated-tv" },
  { title: "Anime", filter: "/chillflix/anime" },
];

// Genre shelves (TMDB genre IDs per type; slug -> [movie, tv]).
export const genres = [
  { title: "Action", filter: "/chillflix/genre/action" },
  { title: "Adventure", filter: "/chillflix/genre/adventure" },
  { title: "Animation", filter: "/chillflix/genre/animation" },
  { title: "Comedy", filter: "/chillflix/genre/comedy" },
  { title: "Crime", filter: "/chillflix/genre/crime" },
  { title: "Documentary", filter: "/chillflix/genre/documentary" },
  { title: "Drama", filter: "/chillflix/genre/drama" },
  { title: "Family", filter: "/chillflix/genre/family" },
  { title: "Fantasy", filter: "/chillflix/genre/fantasy" },
  { title: "History", filter: "/chillflix/genre/history" },
  { title: "Horror", filter: "/chillflix/genre/horror" },
  { title: "Kids", filter: "/chillflix/genre/kids" },
  { title: "Music", filter: "/chillflix/genre/music" },
  { title: "Mystery", filter: "/chillflix/genre/mystery" },
  { title: "Romance", filter: "/chillflix/genre/romance" },
  { title: "Sci-Fi", filter: "/chillflix/genre/sci-fi" },
  { title: "Thriller", filter: "/chillflix/genre/thriller" },
  { title: "War", filter: "/chillflix/genre/war" },
  { title: "Western", filter: "/chillflix/genre/western" },
];
