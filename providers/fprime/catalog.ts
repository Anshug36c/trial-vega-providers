// Fprime — home-screen catalog rows.
//
// The `filter` strings are opaque keys understood by posts.ts, which
// maps each key onto the site TMDB proxy
// (verified live 2026-12-21).

export const catalog = [
  { title: "Trending Now", filter: "/fprime/trending" },
  { title: "Popular Movies", filter: "/fprime/popular-movies" },
  { title: "New Movies", filter: "/fprime/new-movies" },
  { title: "Popular TV Shows", filter: "/fprime/popular-tv" },
  { title: "New TV Shows", filter: "/fprime/new-tv" },
  { title: "Anime", filter: "/fprime/anime" },
  { title: "K-Dramas", filter: "/fprime/kdrama" },
];

// Genre shelves (TMDB genre IDs per type; slug -> [movie, tv]).
export const genres = [
  { title: "Action", filter: "/fprime/genre/action" },
  { title: "Adventure", filter: "/fprime/genre/adventure" },
  { title: "Animation", filter: "/fprime/genre/animation" },
  { title: "Comedy", filter: "/fprime/genre/comedy" },
  { title: "Crime", filter: "/fprime/genre/crime" },
  { title: "Documentary", filter: "/fprime/genre/documentary" },
  { title: "Drama", filter: "/fprime/genre/drama" },
  { title: "Family", filter: "/fprime/genre/family" },
  { title: "Fantasy", filter: "/fprime/genre/fantasy" },
  { title: "History", filter: "/fprime/genre/history" },
  { title: "Horror", filter: "/fprime/genre/horror" },
  { title: "Kids", filter: "/fprime/genre/kids" },
  { title: "Music", filter: "/fprime/genre/music" },
  { title: "Mystery", filter: "/fprime/genre/mystery" },
  { title: "Romance", filter: "/fprime/genre/romance" },
  { title: "Sci-Fi", filter: "/fprime/genre/sci-fi" },
  { title: "Thriller", filter: "/fprime/genre/thriller" },
  { title: "War", filter: "/fprime/genre/war" },
  { title: "Western", filter: "/fprime/genre/western" },
];
