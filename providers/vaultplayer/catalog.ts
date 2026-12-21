// VaultPlayer — home-screen catalog rows.
//
// The `filter` strings are opaque keys understood by posts.ts,
// which maps each key onto TMDB-direct shelves (verified
// live 2026-12-21; the site's own SSR search pages mirror
// TMDB discover params).

export const catalog = [
  { title: "Trending Movies", filter: "/vaultplayer/trending-movies" },
  { title: "Popular Movies", filter: "/vaultplayer/popular-movies" },
  { title: "Top Rated Movies", filter: "/vaultplayer/toprated-movies" },
  { title: "New Movies", filter: "/vaultplayer/new-movies" },
  { title: "Trending TV Shows", filter: "/vaultplayer/trending-tv" },
  { title: "Popular TV Shows", filter: "/vaultplayer/popular-tv" },
  { title: "Top Rated TV Shows", filter: "/vaultplayer/toprated-tv" },
  { title: "Anime", filter: "/vaultplayer/anime" },
];

// Genre shelves (TMDB genre IDs per type; slug -> [movie, tv]).
export const genres = [
  { title: "Action", filter: "/vaultplayer/genre/action" },
  { title: "Adventure", filter: "/vaultplayer/genre/adventure" },
  { title: "Animation", filter: "/vaultplayer/genre/animation" },
  { title: "Comedy", filter: "/vaultplayer/genre/comedy" },
  { title: "Crime", filter: "/vaultplayer/genre/crime" },
  { title: "Documentary", filter: "/vaultplayer/genre/documentary" },
  { title: "Drama", filter: "/vaultplayer/genre/drama" },
  { title: "Family", filter: "/vaultplayer/genre/family" },
  { title: "Fantasy", filter: "/vaultplayer/genre/fantasy" },
  { title: "History", filter: "/vaultplayer/genre/history" },
  { title: "Horror", filter: "/vaultplayer/genre/horror" },
  { title: "Kids", filter: "/vaultplayer/genre/kids" },
  { title: "Music", filter: "/vaultplayer/genre/music" },
  { title: "Mystery", filter: "/vaultplayer/genre/mystery" },
  { title: "Romance", filter: "/vaultplayer/genre/romance" },
  { title: "Sci-Fi", filter: "/vaultplayer/genre/sci-fi" },
  { title: "Thriller", filter: "/vaultplayer/genre/thriller" },
  { title: "War", filter: "/vaultplayer/genre/war" },
  { title: "Western", filter: "/vaultplayer/genre/western" },
];
