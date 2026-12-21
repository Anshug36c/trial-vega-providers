// PStream — home-screen catalog rows.
//
// The `filter` strings are opaque keys understood by posts.ts,
// which maps each key onto TMDB-direct shelves (verified
// live 2026-12-21; the site's own SSR search pages mirror
// TMDB discover params).

export const catalog = [
  { title: "Trending Movies", filter: "/pstream/trending-movies" },
  { title: "Popular Movies", filter: "/pstream/popular-movies" },
  { title: "Top Rated Movies", filter: "/pstream/toprated-movies" },
  { title: "New Movies", filter: "/pstream/new-movies" },
  { title: "Trending TV Shows", filter: "/pstream/trending-tv" },
  { title: "Popular TV Shows", filter: "/pstream/popular-tv" },
  { title: "Top Rated TV Shows", filter: "/pstream/toprated-tv" },
  { title: "Anime", filter: "/pstream/anime" },
];

// Genre shelves (TMDB genre IDs per type; slug -> [movie, tv]).
export const genres = [
  { title: "Action", filter: "/pstream/genre/action" },
  { title: "Adventure", filter: "/pstream/genre/adventure" },
  { title: "Animation", filter: "/pstream/genre/animation" },
  { title: "Comedy", filter: "/pstream/genre/comedy" },
  { title: "Crime", filter: "/pstream/genre/crime" },
  { title: "Documentary", filter: "/pstream/genre/documentary" },
  { title: "Drama", filter: "/pstream/genre/drama" },
  { title: "Family", filter: "/pstream/genre/family" },
  { title: "Fantasy", filter: "/pstream/genre/fantasy" },
  { title: "History", filter: "/pstream/genre/history" },
  { title: "Horror", filter: "/pstream/genre/horror" },
  { title: "Kids", filter: "/pstream/genre/kids" },
  { title: "Music", filter: "/pstream/genre/music" },
  { title: "Mystery", filter: "/pstream/genre/mystery" },
  { title: "Romance", filter: "/pstream/genre/romance" },
  { title: "Sci-Fi", filter: "/pstream/genre/sci-fi" },
  { title: "Thriller", filter: "/pstream/genre/thriller" },
  { title: "War", filter: "/pstream/genre/war" },
  { title: "Western", filter: "/pstream/genre/western" },
];
