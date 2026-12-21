// iMovies — home-screen catalog rows.
//
// The `filter` strings are opaque keys understood by posts.ts,
// which maps each key onto TMDB-direct shelves (verified
// live 2026-12-21; the site's own SSR search pages mirror
// TMDB discover params).

export const catalog = [
  { title: "Trending Movies", filter: "/imovies/trending-movies" },
  { title: "Popular Movies", filter: "/imovies/popular-movies" },
  { title: "Top Rated Movies", filter: "/imovies/toprated-movies" },
  { title: "New Movies", filter: "/imovies/new-movies" },
  { title: "Trending TV Shows", filter: "/imovies/trending-tv" },
  { title: "Popular TV Shows", filter: "/imovies/popular-tv" },
  { title: "Top Rated TV Shows", filter: "/imovies/toprated-tv" },
  { title: "Anime", filter: "/imovies/anime" },
];

// Genre shelves (TMDB genre IDs per type; slug -> [movie, tv]).
export const genres = [
  { title: "Action", filter: "/imovies/genre/action" },
  { title: "Adventure", filter: "/imovies/genre/adventure" },
  { title: "Animation", filter: "/imovies/genre/animation" },
  { title: "Comedy", filter: "/imovies/genre/comedy" },
  { title: "Crime", filter: "/imovies/genre/crime" },
  { title: "Documentary", filter: "/imovies/genre/documentary" },
  { title: "Drama", filter: "/imovies/genre/drama" },
  { title: "Family", filter: "/imovies/genre/family" },
  { title: "Fantasy", filter: "/imovies/genre/fantasy" },
  { title: "History", filter: "/imovies/genre/history" },
  { title: "Horror", filter: "/imovies/genre/horror" },
  { title: "Kids", filter: "/imovies/genre/kids" },
  { title: "Music", filter: "/imovies/genre/music" },
  { title: "Mystery", filter: "/imovies/genre/mystery" },
  { title: "Romance", filter: "/imovies/genre/romance" },
  { title: "Sci-Fi", filter: "/imovies/genre/sci-fi" },
  { title: "Thriller", filter: "/imovies/genre/thriller" },
  { title: "War", filter: "/imovies/genre/war" },
  { title: "Western", filter: "/imovies/genre/western" },
];
