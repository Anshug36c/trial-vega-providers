// 111Flix — home-screen catalog rows.
//
// The `filter` strings are opaque keys understood by posts.ts, which
// maps each key onto the site TMDB proxy
// (verified live 2026-12-21).

export const catalog = [
  { title: "Trending Now", filter: "/111flix/trending" },
  { title: "Popular Movies", filter: "/111flix/popular-movies" },
  { title: "New Movies", filter: "/111flix/new-movies" },
  { title: "Popular TV Shows", filter: "/111flix/popular-tv" },
  { title: "New TV Shows", filter: "/111flix/new-tv" },
  { title: "Anime", filter: "/111flix/anime" },
  { title: "K-Dramas", filter: "/111flix/kdrama" },
];

// Genre shelves (TMDB genre IDs per type; slug -> [movie, tv]).
export const genres = [
  { title: "Action", filter: "/111flix/genre/action" },
  { title: "Adventure", filter: "/111flix/genre/adventure" },
  { title: "Animation", filter: "/111flix/genre/animation" },
  { title: "Comedy", filter: "/111flix/genre/comedy" },
  { title: "Crime", filter: "/111flix/genre/crime" },
  { title: "Documentary", filter: "/111flix/genre/documentary" },
  { title: "Drama", filter: "/111flix/genre/drama" },
  { title: "Family", filter: "/111flix/genre/family" },
  { title: "Fantasy", filter: "/111flix/genre/fantasy" },
  { title: "History", filter: "/111flix/genre/history" },
  { title: "Horror", filter: "/111flix/genre/horror" },
  { title: "Kids", filter: "/111flix/genre/kids" },
  { title: "Music", filter: "/111flix/genre/music" },
  { title: "Mystery", filter: "/111flix/genre/mystery" },
  { title: "Romance", filter: "/111flix/genre/romance" },
  { title: "Sci-Fi", filter: "/111flix/genre/sci-fi" },
  { title: "Thriller", filter: "/111flix/genre/thriller" },
  { title: "War", filter: "/111flix/genre/war" },
  { title: "Western", filter: "/111flix/genre/western" },
];
