// ShuttleTV — home-screen catalog rows.
//
// The `filter` strings are opaque keys understood by posts.ts, which
// maps each key onto the site TMDB proxy
// (verified live 2026-12-21).

export const catalog = [
  { title: "Trending Now", filter: "/shuttletv/trending" },
  { title: "Popular Movies", filter: "/shuttletv/popular-movies" },
  { title: "New Movies", filter: "/shuttletv/new-movies" },
  { title: "Popular TV Shows", filter: "/shuttletv/popular-tv" },
  { title: "New TV Shows", filter: "/shuttletv/new-tv" },
  { title: "Anime", filter: "/shuttletv/anime" },
  { title: "K-Dramas", filter: "/shuttletv/kdrama" },
];

// Genre shelves (TMDB genre IDs per type; slug -> [movie, tv]).
export const genres = [
  { title: "Action", filter: "/shuttletv/genre/action" },
  { title: "Adventure", filter: "/shuttletv/genre/adventure" },
  { title: "Animation", filter: "/shuttletv/genre/animation" },
  { title: "Comedy", filter: "/shuttletv/genre/comedy" },
  { title: "Crime", filter: "/shuttletv/genre/crime" },
  { title: "Documentary", filter: "/shuttletv/genre/documentary" },
  { title: "Drama", filter: "/shuttletv/genre/drama" },
  { title: "Family", filter: "/shuttletv/genre/family" },
  { title: "Fantasy", filter: "/shuttletv/genre/fantasy" },
  { title: "History", filter: "/shuttletv/genre/history" },
  { title: "Horror", filter: "/shuttletv/genre/horror" },
  { title: "Kids", filter: "/shuttletv/genre/kids" },
  { title: "Music", filter: "/shuttletv/genre/music" },
  { title: "Mystery", filter: "/shuttletv/genre/mystery" },
  { title: "Romance", filter: "/shuttletv/genre/romance" },
  { title: "Sci-Fi", filter: "/shuttletv/genre/sci-fi" },
  { title: "Thriller", filter: "/shuttletv/genre/thriller" },
  { title: "War", filter: "/shuttletv/genre/war" },
  { title: "Western", filter: "/shuttletv/genre/western" },
];
