// Netshows — home-screen catalog rows.
//
// The `filter` strings are opaque keys understood by posts.ts,
// which maps each key onto TMDB-direct shelves (verified
// live 2026-12-21; the site's own SSR search pages mirror
// TMDB discover params).

export const catalog = [
  { title: "Trending Movies", filter: "/netshows/trending-movies" },
  { title: "Popular Movies", filter: "/netshows/popular-movies" },
  { title: "Top Rated Movies", filter: "/netshows/toprated-movies" },
  { title: "New Movies", filter: "/netshows/new-movies" },
  { title: "Trending TV Shows", filter: "/netshows/trending-tv" },
  { title: "Popular TV Shows", filter: "/netshows/popular-tv" },
  { title: "Top Rated TV Shows", filter: "/netshows/toprated-tv" },
  { title: "Anime", filter: "/netshows/anime" },
];

// Genre shelves (TMDB genre IDs per type; slug -> [movie, tv]).
export const genres = [
  { title: "Action", filter: "/netshows/genre/action" },
  { title: "Adventure", filter: "/netshows/genre/adventure" },
  { title: "Animation", filter: "/netshows/genre/animation" },
  { title: "Comedy", filter: "/netshows/genre/comedy" },
  { title: "Crime", filter: "/netshows/genre/crime" },
  { title: "Documentary", filter: "/netshows/genre/documentary" },
  { title: "Drama", filter: "/netshows/genre/drama" },
  { title: "Family", filter: "/netshows/genre/family" },
  { title: "Fantasy", filter: "/netshows/genre/fantasy" },
  { title: "History", filter: "/netshows/genre/history" },
  { title: "Horror", filter: "/netshows/genre/horror" },
  { title: "Kids", filter: "/netshows/genre/kids" },
  { title: "Music", filter: "/netshows/genre/music" },
  { title: "Mystery", filter: "/netshows/genre/mystery" },
  { title: "Romance", filter: "/netshows/genre/romance" },
  { title: "Sci-Fi", filter: "/netshows/genre/sci-fi" },
  { title: "Thriller", filter: "/netshows/genre/thriller" },
  { title: "War", filter: "/netshows/genre/war" },
  { title: "Western", filter: "/netshows/genre/western" },
];
