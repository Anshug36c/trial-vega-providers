// DioStream — home-screen catalog rows.
//
// The `filter` strings are opaque keys understood by posts.ts,
// which maps each key onto TMDB-direct shelves (verified
// live 2026-12-21; the site's own SSR search pages mirror
// TMDB discover params).

export const catalog = [
  { title: "Trending Movies", filter: "/diostream/trending-movies" },
  { title: "Popular Movies", filter: "/diostream/popular-movies" },
  { title: "Top Rated Movies", filter: "/diostream/toprated-movies" },
  { title: "New Movies", filter: "/diostream/new-movies" },
  { title: "Trending TV Shows", filter: "/diostream/trending-tv" },
  { title: "Popular TV Shows", filter: "/diostream/popular-tv" },
  { title: "Top Rated TV Shows", filter: "/diostream/toprated-tv" },
  { title: "Anime", filter: "/diostream/anime" },
];

// Genre shelves (TMDB genre IDs per type; slug -> [movie, tv]).
export const genres = [
  { title: "Action", filter: "/diostream/genre/action" },
  { title: "Adventure", filter: "/diostream/genre/adventure" },
  { title: "Animation", filter: "/diostream/genre/animation" },
  { title: "Comedy", filter: "/diostream/genre/comedy" },
  { title: "Crime", filter: "/diostream/genre/crime" },
  { title: "Documentary", filter: "/diostream/genre/documentary" },
  { title: "Drama", filter: "/diostream/genre/drama" },
  { title: "Family", filter: "/diostream/genre/family" },
  { title: "Fantasy", filter: "/diostream/genre/fantasy" },
  { title: "History", filter: "/diostream/genre/history" },
  { title: "Horror", filter: "/diostream/genre/horror" },
  { title: "Kids", filter: "/diostream/genre/kids" },
  { title: "Music", filter: "/diostream/genre/music" },
  { title: "Mystery", filter: "/diostream/genre/mystery" },
  { title: "Romance", filter: "/diostream/genre/romance" },
  { title: "Sci-Fi", filter: "/diostream/genre/sci-fi" },
  { title: "Thriller", filter: "/diostream/genre/thriller" },
  { title: "War", filter: "/diostream/genre/war" },
  { title: "Western", filter: "/diostream/genre/western" },
];
