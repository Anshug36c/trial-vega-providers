// Reelix — home-screen catalog rows.
//
// The `filter` strings are opaque keys understood by posts.ts,
// which maps each key onto the site's SSR browse pages
// (/movies, /anime) or TMDB-direct shelves for TV rows
// (verified live 2026-12-21).

export const catalog = [
  { title: "Trending Movies", filter: "/reelix/trending-movies" },
  { title: "Popular Movies", filter: "/reelix/popular-movies" },
  { title: "Top Rated Movies", filter: "/reelix/toprated-movies" },
  { title: "New Movies", filter: "/reelix/new-movies" },
  { title: "Trending TV Shows", filter: "/reelix/trending-tv" },
  { title: "Popular TV Shows", filter: "/reelix/popular-tv" },
  { title: "Top Rated TV Shows", filter: "/reelix/toprated-tv" },
  { title: "Anime", filter: "/reelix/anime" },
];

// Genre shelves (TMDB genre IDs per type; slug -> [movie, tv]).
export const genres = [
  { title: "Action", filter: "/reelix/genre/action" },
  { title: "Adventure", filter: "/reelix/genre/adventure" },
  { title: "Animation", filter: "/reelix/genre/animation" },
  { title: "Comedy", filter: "/reelix/genre/comedy" },
  { title: "Crime", filter: "/reelix/genre/crime" },
  { title: "Documentary", filter: "/reelix/genre/documentary" },
  { title: "Drama", filter: "/reelix/genre/drama" },
  { title: "Family", filter: "/reelix/genre/family" },
  { title: "Fantasy", filter: "/reelix/genre/fantasy" },
  { title: "History", filter: "/reelix/genre/history" },
  { title: "Horror", filter: "/reelix/genre/horror" },
  { title: "Kids", filter: "/reelix/genre/kids" },
  { title: "Music", filter: "/reelix/genre/music" },
  { title: "Mystery", filter: "/reelix/genre/mystery" },
  { title: "Romance", filter: "/reelix/genre/romance" },
  { title: "Sci-Fi", filter: "/reelix/genre/sci-fi" },
  { title: "Thriller", filter: "/reelix/genre/thriller" },
  { title: "War", filter: "/reelix/genre/war" },
  { title: "Western", filter: "/reelix/genre/western" },
];
