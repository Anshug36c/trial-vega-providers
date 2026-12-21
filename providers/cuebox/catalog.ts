// Cuebox — home-screen catalog rows.
//
// The `filter` strings are opaque keys understood by posts.ts,
// which maps each key onto the site catalog API
// (https://cuebox.tv/api/catalog/browse; verified live
// 2026-12-21).

export const catalog = [
  { title: "Trending Movies", filter: "/cuebox/trending-movies" },
  { title: "Popular Movies", filter: "/cuebox/popular-movies" },
  { title: "Top Rated Movies", filter: "/cuebox/toprated-movies" },
  { title: "New Movies", filter: "/cuebox/new-movies" },
  { title: "Trending TV Shows", filter: "/cuebox/trending-tv" },
  { title: "Popular TV Shows", filter: "/cuebox/popular-tv" },
  { title: "Top Rated TV Shows", filter: "/cuebox/toprated-tv" },
  { title: "Anime", filter: "/cuebox/anime" },
];

// Genre shelves (genre names per type — the API filters by
// name; slug -> [movie, tv]).
export const genres = [
  { title: "Action", filter: "/cuebox/genre/action" },
  { title: "Adventure", filter: "/cuebox/genre/adventure" },
  { title: "Animation", filter: "/cuebox/genre/animation" },
  { title: "Comedy", filter: "/cuebox/genre/comedy" },
  { title: "Crime", filter: "/cuebox/genre/crime" },
  { title: "Documentary", filter: "/cuebox/genre/documentary" },
  { title: "Drama", filter: "/cuebox/genre/drama" },
  { title: "Family", filter: "/cuebox/genre/family" },
  { title: "Fantasy", filter: "/cuebox/genre/fantasy" },
  { title: "History", filter: "/cuebox/genre/history" },
  { title: "Horror", filter: "/cuebox/genre/horror" },
  { title: "Kids", filter: "/cuebox/genre/kids" },
  { title: "Music", filter: "/cuebox/genre/music" },
  { title: "Mystery", filter: "/cuebox/genre/mystery" },
  { title: "Romance", filter: "/cuebox/genre/romance" },
  { title: "Sci-Fi", filter: "/cuebox/genre/sci-fi" },
  { title: "Thriller", filter: "/cuebox/genre/thriller" },
  { title: "War", filter: "/cuebox/genre/war" },
  { title: "Western", filter: "/cuebox/genre/western" },
];
