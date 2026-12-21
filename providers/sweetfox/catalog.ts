// SweetFox — home-screen catalog rows.
//
// The `filter` strings are opaque keys understood by posts.ts, which
// maps each key onto the site TMDB proxy
// (verified live 2026-12-21).

export const catalog = [
  { title: "Trending Now", filter: "/sweetfox/trending" },
  { title: "Popular Movies", filter: "/sweetfox/popular-movies" },
  { title: "New Movies", filter: "/sweetfox/new-movies" },
  { title: "Popular TV Shows", filter: "/sweetfox/popular-tv" },
  { title: "New TV Shows", filter: "/sweetfox/new-tv" },
  { title: "Anime", filter: "/sweetfox/anime" },
  { title: "K-Dramas", filter: "/sweetfox/kdrama" },
];

// Genre shelves (TMDB genre IDs per type; slug -> [movie, tv]).
export const genres = [
  { title: "Action", filter: "/sweetfox/genre/action" },
  { title: "Adventure", filter: "/sweetfox/genre/adventure" },
  { title: "Animation", filter: "/sweetfox/genre/animation" },
  { title: "Comedy", filter: "/sweetfox/genre/comedy" },
  { title: "Crime", filter: "/sweetfox/genre/crime" },
  { title: "Documentary", filter: "/sweetfox/genre/documentary" },
  { title: "Drama", filter: "/sweetfox/genre/drama" },
  { title: "Family", filter: "/sweetfox/genre/family" },
  { title: "Fantasy", filter: "/sweetfox/genre/fantasy" },
  { title: "History", filter: "/sweetfox/genre/history" },
  { title: "Horror", filter: "/sweetfox/genre/horror" },
  { title: "Kids", filter: "/sweetfox/genre/kids" },
  { title: "Music", filter: "/sweetfox/genre/music" },
  { title: "Mystery", filter: "/sweetfox/genre/mystery" },
  { title: "Romance", filter: "/sweetfox/genre/romance" },
  { title: "Sci-Fi", filter: "/sweetfox/genre/sci-fi" },
  { title: "Thriller", filter: "/sweetfox/genre/thriller" },
  { title: "War", filter: "/sweetfox/genre/war" },
  { title: "Western", filter: "/sweetfox/genre/western" },
];
