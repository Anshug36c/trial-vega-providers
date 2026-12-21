// 7Movies — home-screen catalog rows.
//
// The `filter` strings are opaque keys understood by posts.ts, which
// maps each key onto the site API (`GET /api/discover` on
// 7movies.mn — verified live 2026-12-21).

export const catalog = [
  { title: "Trending Now", filter: "/sevenmovies/trending" },
  { title: "Popular Movies", filter: "/sevenmovies/popular-movies" },
  { title: "New Movies", filter: "/sevenmovies/new-movies" },
  { title: "Popular TV Shows", filter: "/sevenmovies/popular-tv" },
  { title: "New TV Shows", filter: "/sevenmovies/new-tv" },
  { title: "Anime", filter: "/sevenmovies/anime" },
  { title: "K-Dramas", filter: "/sevenmovies/kdrama" },
];

// Genre shelves (TMDB genre IDs per type; slug -> [movie, tv]).
export const genres = [
  { title: "Action", filter: "/sevenmovies/genre/action" },
  { title: "Adventure", filter: "/sevenmovies/genre/adventure" },
  { title: "Animation", filter: "/sevenmovies/genre/animation" },
  { title: "Comedy", filter: "/sevenmovies/genre/comedy" },
  { title: "Crime", filter: "/sevenmovies/genre/crime" },
  { title: "Documentary", filter: "/sevenmovies/genre/documentary" },
  { title: "Drama", filter: "/sevenmovies/genre/drama" },
  { title: "Family", filter: "/sevenmovies/genre/family" },
  { title: "Fantasy", filter: "/sevenmovies/genre/fantasy" },
  { title: "History", filter: "/sevenmovies/genre/history" },
  { title: "Horror", filter: "/sevenmovies/genre/horror" },
  { title: "Kids", filter: "/sevenmovies/genre/kids" },
  { title: "Music", filter: "/sevenmovies/genre/music" },
  { title: "Mystery", filter: "/sevenmovies/genre/mystery" },
  { title: "Romance", filter: "/sevenmovies/genre/romance" },
  { title: "Sci-Fi", filter: "/sevenmovies/genre/sci-fi" },
  { title: "Thriller", filter: "/sevenmovies/genre/thriller" },
  { title: "War", filter: "/sevenmovies/genre/war" },
  { title: "Western", filter: "/sevenmovies/genre/western" },
];
