// BingeBang — home-screen catalog rows.
//
// The `filter` strings are opaque keys understood by posts.ts,
// which maps each key onto the site API
// (https://bingebang.sx/api; verified live 2026-12-21).

export const catalog = [
  { title: "Trending Movies", filter: "/bingebang/trending-movies" },
  { title: "Popular Movies", filter: "/bingebang/popular-movies" },
  { title: "Top Rated Movies", filter: "/bingebang/toprated-movies" },
  { title: "Now Playing", filter: "/bingebang/now-playing" },
  { title: "Newly Added Movies", filter: "/bingebang/new-movies" },
  { title: "Trending TV Shows", filter: "/bingebang/trending-tv" },
  { title: "Popular TV Shows", filter: "/bingebang/popular-tv" },
  { title: "Top Rated TV Shows", filter: "/bingebang/toprated-tv" },
  { title: "On The Air", filter: "/bingebang/on-the-air" },
  { title: "Newly Added TV Shows", filter: "/bingebang/new-tv" },
  { title: "Anime", filter: "/bingebang/anime" },
];

// Genre shelves (TMDB genre IDs per type; slug -> [movie, tv]).
export const genres = [
  { title: "Action", filter: "/bingebang/genre/action" },
  { title: "Adventure", filter: "/bingebang/genre/adventure" },
  { title: "Animation", filter: "/bingebang/genre/animation" },
  { title: "Comedy", filter: "/bingebang/genre/comedy" },
  { title: "Crime", filter: "/bingebang/genre/crime" },
  { title: "Documentary", filter: "/bingebang/genre/documentary" },
  { title: "Drama", filter: "/bingebang/genre/drama" },
  { title: "Family", filter: "/bingebang/genre/family" },
  { title: "Fantasy", filter: "/bingebang/genre/fantasy" },
  { title: "History", filter: "/bingebang/genre/history" },
  { title: "Horror", filter: "/bingebang/genre/horror" },
  { title: "Kids", filter: "/bingebang/genre/kids" },
  { title: "Music", filter: "/bingebang/genre/music" },
  { title: "Mystery", filter: "/bingebang/genre/mystery" },
  { title: "Romance", filter: "/bingebang/genre/romance" },
  { title: "Sci-Fi", filter: "/bingebang/genre/sci-fi" },
  { title: "Thriller", filter: "/bingebang/genre/thriller" },
  { title: "War", filter: "/bingebang/genre/war" },
  { title: "Western", filter: "/bingebang/genre/western" },
];
