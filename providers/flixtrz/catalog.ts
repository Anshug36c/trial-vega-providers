// FlixTrz — home-screen catalog rows.
//
// The `filter` strings are opaque keys understood by posts.ts,
// which maps each key onto TMDB-direct shelves (verified
// live 2026-12-21; the site's own SSR search pages mirror
// TMDB discover params).

export const catalog = [
  { title: "Trending Movies", filter: "/flixtrz/trending-movies" },
  { title: "Popular Movies", filter: "/flixtrz/popular-movies" },
  { title: "Top Rated Movies", filter: "/flixtrz/toprated-movies" },
  { title: "New Movies", filter: "/flixtrz/new-movies" },
  { title: "Trending TV Shows", filter: "/flixtrz/trending-tv" },
  { title: "Popular TV Shows", filter: "/flixtrz/popular-tv" },
  { title: "Top Rated TV Shows", filter: "/flixtrz/toprated-tv" },
  { title: "Anime", filter: "/flixtrz/anime" },
];

// Genre shelves (TMDB genre IDs per type; slug -> [movie, tv]).
export const genres = [
  { title: "Action", filter: "/flixtrz/genre/action" },
  { title: "Adventure", filter: "/flixtrz/genre/adventure" },
  { title: "Animation", filter: "/flixtrz/genre/animation" },
  { title: "Comedy", filter: "/flixtrz/genre/comedy" },
  { title: "Crime", filter: "/flixtrz/genre/crime" },
  { title: "Documentary", filter: "/flixtrz/genre/documentary" },
  { title: "Drama", filter: "/flixtrz/genre/drama" },
  { title: "Family", filter: "/flixtrz/genre/family" },
  { title: "Fantasy", filter: "/flixtrz/genre/fantasy" },
  { title: "History", filter: "/flixtrz/genre/history" },
  { title: "Horror", filter: "/flixtrz/genre/horror" },
  { title: "Kids", filter: "/flixtrz/genre/kids" },
  { title: "Music", filter: "/flixtrz/genre/music" },
  { title: "Mystery", filter: "/flixtrz/genre/mystery" },
  { title: "Romance", filter: "/flixtrz/genre/romance" },
  { title: "Sci-Fi", filter: "/flixtrz/genre/sci-fi" },
  { title: "Thriller", filter: "/flixtrz/genre/thriller" },
  { title: "War", filter: "/flixtrz/genre/war" },
  { title: "Western", filter: "/flixtrz/genre/western" },
];
