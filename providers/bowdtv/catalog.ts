// BowdTV — home-screen catalog rows.
//
// The `filter` strings are opaque keys understood by posts.ts,
// which maps each key onto TMDB-direct shelves (verified
// live 2026-12-21; the site's own SSR search pages mirror
// TMDB discover params).

export const catalog = [
  { title: "Trending Movies", filter: "/bowdtv/trending-movies" },
  { title: "Popular Movies", filter: "/bowdtv/popular-movies" },
  { title: "Top Rated Movies", filter: "/bowdtv/toprated-movies" },
  { title: "New Movies", filter: "/bowdtv/new-movies" },
  { title: "Trending TV Shows", filter: "/bowdtv/trending-tv" },
  { title: "Popular TV Shows", filter: "/bowdtv/popular-tv" },
  { title: "Top Rated TV Shows", filter: "/bowdtv/toprated-tv" },
  { title: "Anime", filter: "/bowdtv/anime" },
];

// Genre shelves (TMDB genre IDs per type; slug -> [movie, tv]).
export const genres = [
  { title: "Action", filter: "/bowdtv/genre/action" },
  { title: "Adventure", filter: "/bowdtv/genre/adventure" },
  { title: "Animation", filter: "/bowdtv/genre/animation" },
  { title: "Comedy", filter: "/bowdtv/genre/comedy" },
  { title: "Crime", filter: "/bowdtv/genre/crime" },
  { title: "Documentary", filter: "/bowdtv/genre/documentary" },
  { title: "Drama", filter: "/bowdtv/genre/drama" },
  { title: "Family", filter: "/bowdtv/genre/family" },
  { title: "Fantasy", filter: "/bowdtv/genre/fantasy" },
  { title: "History", filter: "/bowdtv/genre/history" },
  { title: "Horror", filter: "/bowdtv/genre/horror" },
  { title: "Kids", filter: "/bowdtv/genre/kids" },
  { title: "Music", filter: "/bowdtv/genre/music" },
  { title: "Mystery", filter: "/bowdtv/genre/mystery" },
  { title: "Romance", filter: "/bowdtv/genre/romance" },
  { title: "Sci-Fi", filter: "/bowdtv/genre/sci-fi" },
  { title: "Thriller", filter: "/bowdtv/genre/thriller" },
  { title: "War", filter: "/bowdtv/genre/war" },
  { title: "Western", filter: "/bowdtv/genre/western" },
];
