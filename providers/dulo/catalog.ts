// Dulo — home-screen catalog rows.
//
// The `filter` strings are opaque keys understood by posts.ts,
// which maps each key onto TMDB-direct shelves (verified
// live 2026-12-21; the site's own SSR search pages mirror
// TMDB discover params).

export const catalog = [
  { title: "Trending Movies", filter: "/dulo/trending-movies" },
  { title: "Popular Movies", filter: "/dulo/popular-movies" },
  { title: "Top Rated Movies", filter: "/dulo/toprated-movies" },
  { title: "New Movies", filter: "/dulo/new-movies" },
  { title: "Trending TV Shows", filter: "/dulo/trending-tv" },
  { title: "Popular TV Shows", filter: "/dulo/popular-tv" },
  { title: "Top Rated TV Shows", filter: "/dulo/toprated-tv" },
  { title: "Anime", filter: "/dulo/anime" },
];

// Genre shelves (TMDB genre IDs per type; slug -> [movie, tv]).
export const genres = [
  { title: "Action", filter: "/dulo/genre/action" },
  { title: "Adventure", filter: "/dulo/genre/adventure" },
  { title: "Animation", filter: "/dulo/genre/animation" },
  { title: "Comedy", filter: "/dulo/genre/comedy" },
  { title: "Crime", filter: "/dulo/genre/crime" },
  { title: "Documentary", filter: "/dulo/genre/documentary" },
  { title: "Drama", filter: "/dulo/genre/drama" },
  { title: "Family", filter: "/dulo/genre/family" },
  { title: "Fantasy", filter: "/dulo/genre/fantasy" },
  { title: "History", filter: "/dulo/genre/history" },
  { title: "Horror", filter: "/dulo/genre/horror" },
  { title: "Kids", filter: "/dulo/genre/kids" },
  { title: "Music", filter: "/dulo/genre/music" },
  { title: "Mystery", filter: "/dulo/genre/mystery" },
  { title: "Romance", filter: "/dulo/genre/romance" },
  { title: "Sci-Fi", filter: "/dulo/genre/sci-fi" },
  { title: "Thriller", filter: "/dulo/genre/thriller" },
  { title: "War", filter: "/dulo/genre/war" },
  { title: "Western", filter: "/dulo/genre/western" },
];
