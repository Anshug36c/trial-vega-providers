// FlikHub — home-screen catalog rows.
//
// The `filter` strings are opaque keys understood by posts.ts, which
// maps each key onto FlikHub's TMDB proxy (`/api/tmdb/...` on
// flikhub.net — verified live 2026-12-21).

export const catalog = [
  { title: "Trending Now", filter: "/flikhub/trending" },
  { title: "Popular Movies", filter: "/flikhub/popular-movies" },
  { title: "New Movies", filter: "/flikhub/new-movies" },
  { title: "Popular TV Shows", filter: "/flikhub/popular-tv" },
  { title: "New TV Shows", filter: "/flikhub/new-tv" },
  { title: "Anime", filter: "/flikhub/anime" },
  { title: "K-Dramas", filter: "/flikhub/kdrama" },
];

// Genre shelves (TMDB genre IDs per type; slug -> [movie, tv]).
export const genres = [
  { title: "Action", filter: "/flikhub/genre/action" },
  { title: "Adventure", filter: "/flikhub/genre/adventure" },
  { title: "Animation", filter: "/flikhub/genre/animation" },
  { title: "Comedy", filter: "/flikhub/genre/comedy" },
  { title: "Crime", filter: "/flikhub/genre/crime" },
  { title: "Documentary", filter: "/flikhub/genre/documentary" },
  { title: "Drama", filter: "/flikhub/genre/drama" },
  { title: "Family", filter: "/flikhub/genre/family" },
  { title: "Fantasy", filter: "/flikhub/genre/fantasy" },
  { title: "History", filter: "/flikhub/genre/history" },
  { title: "Horror", filter: "/flikhub/genre/horror" },
  { title: "Kids", filter: "/flikhub/genre/kids" },
  { title: "Music", filter: "/flikhub/genre/music" },
  { title: "Mystery", filter: "/flikhub/genre/mystery" },
  { title: "Romance", filter: "/flikhub/genre/romance" },
  { title: "Sci-Fi", filter: "/flikhub/genre/sci-fi" },
  { title: "Thriller", filter: "/flikhub/genre/thriller" },
  { title: "War", filter: "/flikhub/genre/war" },
  { title: "Western", filter: "/flikhub/genre/western" },
];
