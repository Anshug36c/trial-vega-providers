// MoviePlex — home-screen catalog rows.
//
// The `filter` strings are opaque keys understood by posts.ts,
// which maps each key onto TMDB-direct shelves (verified
// live 2026-12-21; the site's own SSR search pages mirror
// TMDB discover params).

export const catalog = [
  { title: "Trending Movies", filter: "/movieplex/trending-movies" },
  { title: "Popular Movies", filter: "/movieplex/popular-movies" },
  { title: "Top Rated Movies", filter: "/movieplex/toprated-movies" },
  { title: "New Movies", filter: "/movieplex/new-movies" },
  { title: "Trending TV Shows", filter: "/movieplex/trending-tv" },
  { title: "Popular TV Shows", filter: "/movieplex/popular-tv" },
  { title: "Top Rated TV Shows", filter: "/movieplex/toprated-tv" },
  { title: "Anime", filter: "/movieplex/anime" },
];

// Genre shelves (TMDB genre IDs per type; slug -> [movie, tv]).
export const genres = [
  { title: "Action", filter: "/movieplex/genre/action" },
  { title: "Adventure", filter: "/movieplex/genre/adventure" },
  { title: "Animation", filter: "/movieplex/genre/animation" },
  { title: "Comedy", filter: "/movieplex/genre/comedy" },
  { title: "Crime", filter: "/movieplex/genre/crime" },
  { title: "Documentary", filter: "/movieplex/genre/documentary" },
  { title: "Drama", filter: "/movieplex/genre/drama" },
  { title: "Family", filter: "/movieplex/genre/family" },
  { title: "Fantasy", filter: "/movieplex/genre/fantasy" },
  { title: "History", filter: "/movieplex/genre/history" },
  { title: "Horror", filter: "/movieplex/genre/horror" },
  { title: "Kids", filter: "/movieplex/genre/kids" },
  { title: "Music", filter: "/movieplex/genre/music" },
  { title: "Mystery", filter: "/movieplex/genre/mystery" },
  { title: "Romance", filter: "/movieplex/genre/romance" },
  { title: "Sci-Fi", filter: "/movieplex/genre/sci-fi" },
  { title: "Thriller", filter: "/movieplex/genre/thriller" },
  { title: "War", filter: "/movieplex/genre/war" },
  { title: "Western", filter: "/movieplex/genre/western" },
];
