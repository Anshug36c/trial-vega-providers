// MovieBite — home-screen catalog rows.
//
// The `filter` strings are opaque keys understood by posts.ts,
// which maps each key onto TMDB-direct shelves (verified
// live 2026-12-21; the site's own SSR search pages mirror
// TMDB discover params).

export const catalog = [
  { title: "Trending Movies", filter: "/moviebite/trending-movies" },
  { title: "Popular Movies", filter: "/moviebite/popular-movies" },
  { title: "Top Rated Movies", filter: "/moviebite/toprated-movies" },
  { title: "New Movies", filter: "/moviebite/new-movies" },
  { title: "Trending TV Shows", filter: "/moviebite/trending-tv" },
  { title: "Popular TV Shows", filter: "/moviebite/popular-tv" },
  { title: "Top Rated TV Shows", filter: "/moviebite/toprated-tv" },
  { title: "Anime", filter: "/moviebite/anime" },
];

// Genre shelves (TMDB genre IDs per type; slug -> [movie, tv]).
export const genres = [
  { title: "Action", filter: "/moviebite/genre/action" },
  { title: "Adventure", filter: "/moviebite/genre/adventure" },
  { title: "Animation", filter: "/moviebite/genre/animation" },
  { title: "Comedy", filter: "/moviebite/genre/comedy" },
  { title: "Crime", filter: "/moviebite/genre/crime" },
  { title: "Documentary", filter: "/moviebite/genre/documentary" },
  { title: "Drama", filter: "/moviebite/genre/drama" },
  { title: "Family", filter: "/moviebite/genre/family" },
  { title: "Fantasy", filter: "/moviebite/genre/fantasy" },
  { title: "History", filter: "/moviebite/genre/history" },
  { title: "Horror", filter: "/moviebite/genre/horror" },
  { title: "Kids", filter: "/moviebite/genre/kids" },
  { title: "Music", filter: "/moviebite/genre/music" },
  { title: "Mystery", filter: "/moviebite/genre/mystery" },
  { title: "Romance", filter: "/moviebite/genre/romance" },
  { title: "Sci-Fi", filter: "/moviebite/genre/sci-fi" },
  { title: "Thriller", filter: "/moviebite/genre/thriller" },
  { title: "War", filter: "/moviebite/genre/war" },
  { title: "Western", filter: "/moviebite/genre/western" },
];
