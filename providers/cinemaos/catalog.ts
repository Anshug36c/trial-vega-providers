// CinemaOS — home-screen catalog rows.
//
// The `filter` strings are opaque keys understood by posts.ts,
// which maps each key onto TMDB-direct shelves (verified
// live 2026-12-21; the site's own SSR search pages mirror
// TMDB discover params).

export const catalog = [
  { title: "Trending Movies", filter: "/cinemaos/trending-movies" },
  { title: "Popular Movies", filter: "/cinemaos/popular-movies" },
  { title: "Top Rated Movies", filter: "/cinemaos/toprated-movies" },
  { title: "New Movies", filter: "/cinemaos/new-movies" },
  { title: "Trending TV Shows", filter: "/cinemaos/trending-tv" },
  { title: "Popular TV Shows", filter: "/cinemaos/popular-tv" },
  { title: "Top Rated TV Shows", filter: "/cinemaos/toprated-tv" },
  { title: "Anime", filter: "/cinemaos/anime" },
];

// Genre shelves (TMDB genre IDs per type; slug -> [movie, tv]).
export const genres = [
  { title: "Action", filter: "/cinemaos/genre/action" },
  { title: "Adventure", filter: "/cinemaos/genre/adventure" },
  { title: "Animation", filter: "/cinemaos/genre/animation" },
  { title: "Comedy", filter: "/cinemaos/genre/comedy" },
  { title: "Crime", filter: "/cinemaos/genre/crime" },
  { title: "Documentary", filter: "/cinemaos/genre/documentary" },
  { title: "Drama", filter: "/cinemaos/genre/drama" },
  { title: "Family", filter: "/cinemaos/genre/family" },
  { title: "Fantasy", filter: "/cinemaos/genre/fantasy" },
  { title: "History", filter: "/cinemaos/genre/history" },
  { title: "Horror", filter: "/cinemaos/genre/horror" },
  { title: "Kids", filter: "/cinemaos/genre/kids" },
  { title: "Music", filter: "/cinemaos/genre/music" },
  { title: "Mystery", filter: "/cinemaos/genre/mystery" },
  { title: "Romance", filter: "/cinemaos/genre/romance" },
  { title: "Sci-Fi", filter: "/cinemaos/genre/sci-fi" },
  { title: "Thriller", filter: "/cinemaos/genre/thriller" },
  { title: "War", filter: "/cinemaos/genre/war" },
  { title: "Western", filter: "/cinemaos/genre/western" },
];
