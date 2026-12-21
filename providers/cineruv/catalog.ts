// Cineruv — home-screen catalog rows.
//
// The `filter` strings are opaque keys understood by posts.ts,
// which maps each key onto TMDB-direct shelves (verified
// live 2026-12-21; the site's own SSR search pages mirror
// TMDB discover params).

export const catalog = [
  { title: "Trending Movies", filter: "/cineruv/trending-movies" },
  { title: "Popular Movies", filter: "/cineruv/popular-movies" },
  { title: "Top Rated Movies", filter: "/cineruv/toprated-movies" },
  { title: "New Movies", filter: "/cineruv/new-movies" },
  { title: "Trending TV Shows", filter: "/cineruv/trending-tv" },
  { title: "Popular TV Shows", filter: "/cineruv/popular-tv" },
  { title: "Top Rated TV Shows", filter: "/cineruv/toprated-tv" },
  { title: "Anime", filter: "/cineruv/anime" },
];

// Genre shelves (TMDB genre IDs per type; slug -> [movie, tv]).
export const genres = [
  { title: "Action", filter: "/cineruv/genre/action" },
  { title: "Adventure", filter: "/cineruv/genre/adventure" },
  { title: "Animation", filter: "/cineruv/genre/animation" },
  { title: "Comedy", filter: "/cineruv/genre/comedy" },
  { title: "Crime", filter: "/cineruv/genre/crime" },
  { title: "Documentary", filter: "/cineruv/genre/documentary" },
  { title: "Drama", filter: "/cineruv/genre/drama" },
  { title: "Family", filter: "/cineruv/genre/family" },
  { title: "Fantasy", filter: "/cineruv/genre/fantasy" },
  { title: "History", filter: "/cineruv/genre/history" },
  { title: "Horror", filter: "/cineruv/genre/horror" },
  { title: "Kids", filter: "/cineruv/genre/kids" },
  { title: "Music", filter: "/cineruv/genre/music" },
  { title: "Mystery", filter: "/cineruv/genre/mystery" },
  { title: "Romance", filter: "/cineruv/genre/romance" },
  { title: "Sci-Fi", filter: "/cineruv/genre/sci-fi" },
  { title: "Thriller", filter: "/cineruv/genre/thriller" },
  { title: "War", filter: "/cineruv/genre/war" },
  { title: "Western", filter: "/cineruv/genre/western" },
];
