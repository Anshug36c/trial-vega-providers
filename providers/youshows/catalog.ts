// YouShows — home-screen catalog rows.
//
// The `filter` strings are opaque keys understood by posts.ts,
// which maps each key onto TMDB-direct shelves (verified
// live 2026-12-21; the site's own SSR search pages mirror
// TMDB discover params).

export const catalog = [
  { title: "Trending Movies", filter: "/youshows/trending-movies" },
  { title: "Popular Movies", filter: "/youshows/popular-movies" },
  { title: "Top Rated Movies", filter: "/youshows/toprated-movies" },
  { title: "New Movies", filter: "/youshows/new-movies" },
  { title: "Trending TV Shows", filter: "/youshows/trending-tv" },
  { title: "Popular TV Shows", filter: "/youshows/popular-tv" },
  { title: "Top Rated TV Shows", filter: "/youshows/toprated-tv" },
  { title: "Anime", filter: "/youshows/anime" },
];

// Genre shelves (TMDB genre IDs per type; slug -> [movie, tv]).
export const genres = [
  { title: "Action", filter: "/youshows/genre/action" },
  { title: "Adventure", filter: "/youshows/genre/adventure" },
  { title: "Animation", filter: "/youshows/genre/animation" },
  { title: "Comedy", filter: "/youshows/genre/comedy" },
  { title: "Crime", filter: "/youshows/genre/crime" },
  { title: "Documentary", filter: "/youshows/genre/documentary" },
  { title: "Drama", filter: "/youshows/genre/drama" },
  { title: "Family", filter: "/youshows/genre/family" },
  { title: "Fantasy", filter: "/youshows/genre/fantasy" },
  { title: "History", filter: "/youshows/genre/history" },
  { title: "Horror", filter: "/youshows/genre/horror" },
  { title: "Kids", filter: "/youshows/genre/kids" },
  { title: "Music", filter: "/youshows/genre/music" },
  { title: "Mystery", filter: "/youshows/genre/mystery" },
  { title: "Romance", filter: "/youshows/genre/romance" },
  { title: "Sci-Fi", filter: "/youshows/genre/sci-fi" },
  { title: "Thriller", filter: "/youshows/genre/thriller" },
  { title: "War", filter: "/youshows/genre/war" },
  { title: "Western", filter: "/youshows/genre/western" },
];
