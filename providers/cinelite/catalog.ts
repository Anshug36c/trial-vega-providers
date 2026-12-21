// CineLite — home-screen catalog rows.
//
// The `filter` strings are opaque keys understood by posts.ts, which
// maps each key onto the site TMDB proxy
// (verified live 2026-12-21).

export const catalog = [
  { title: "Trending Now", filter: "/cinelite/trending" },
  { title: "Popular Movies", filter: "/cinelite/popular-movies" },
  { title: "New Movies", filter: "/cinelite/new-movies" },
  { title: "Popular TV Shows", filter: "/cinelite/popular-tv" },
  { title: "New TV Shows", filter: "/cinelite/new-tv" },
  { title: "Anime", filter: "/cinelite/anime" },
  { title: "K-Dramas", filter: "/cinelite/kdrama" },
];

// Genre shelves (TMDB genre IDs per type; slug -> [movie, tv]).
export const genres = [
  { title: "Action", filter: "/cinelite/genre/action" },
  { title: "Adventure", filter: "/cinelite/genre/adventure" },
  { title: "Animation", filter: "/cinelite/genre/animation" },
  { title: "Comedy", filter: "/cinelite/genre/comedy" },
  { title: "Crime", filter: "/cinelite/genre/crime" },
  { title: "Documentary", filter: "/cinelite/genre/documentary" },
  { title: "Drama", filter: "/cinelite/genre/drama" },
  { title: "Family", filter: "/cinelite/genre/family" },
  { title: "Fantasy", filter: "/cinelite/genre/fantasy" },
  { title: "History", filter: "/cinelite/genre/history" },
  { title: "Horror", filter: "/cinelite/genre/horror" },
  { title: "Kids", filter: "/cinelite/genre/kids" },
  { title: "Music", filter: "/cinelite/genre/music" },
  { title: "Mystery", filter: "/cinelite/genre/mystery" },
  { title: "Romance", filter: "/cinelite/genre/romance" },
  { title: "Sci-Fi", filter: "/cinelite/genre/sci-fi" },
  { title: "Thriller", filter: "/cinelite/genre/thriller" },
  { title: "War", filter: "/cinelite/genre/war" },
  { title: "Western", filter: "/cinelite/genre/western" },
];
