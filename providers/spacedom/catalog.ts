// Spacedom — home-screen catalog rows.
//
// The `filter` strings are opaque keys understood by posts.ts,
// which maps each key onto the site's own API
// (https://api.spacedom.fun/api; verified live 2026-12-21).

export const catalog = [
  { title: "Trending Movies", filter: "/spacedom/trending-movies" },
  { title: "Popular Movies", filter: "/spacedom/popular-movies" },
  { title: "Top Rated Movies", filter: "/spacedom/toprated-movies" },
  { title: "Now Playing", filter: "/spacedom/now-playing" },
  { title: "Upcoming Movies", filter: "/spacedom/upcoming" },
  { title: "Trending TV Shows", filter: "/spacedom/trending-tv" },
  { title: "Popular TV Shows", filter: "/spacedom/popular-tv" },
  { title: "Top Rated TV Shows", filter: "/spacedom/toprated-tv" },
  { title: "On The Air", filter: "/spacedom/on-the-air" },
  { title: "Airing Today", filter: "/spacedom/airing-today" },
  { title: "Anime", filter: "/spacedom/anime" },
];

// Genre shelves (TMDB genre IDs per type; slug -> [movie, tv]).
export const genres = [
  { title: "Action", filter: "/spacedom/genre/action" },
  { title: "Adventure", filter: "/spacedom/genre/adventure" },
  { title: "Animation", filter: "/spacedom/genre/animation" },
  { title: "Comedy", filter: "/spacedom/genre/comedy" },
  { title: "Crime", filter: "/spacedom/genre/crime" },
  { title: "Documentary", filter: "/spacedom/genre/documentary" },
  { title: "Drama", filter: "/spacedom/genre/drama" },
  { title: "Family", filter: "/spacedom/genre/family" },
  { title: "Fantasy", filter: "/spacedom/genre/fantasy" },
  { title: "History", filter: "/spacedom/genre/history" },
  { title: "Horror", filter: "/spacedom/genre/horror" },
  { title: "Kids", filter: "/spacedom/genre/kids" },
  { title: "Music", filter: "/spacedom/genre/music" },
  { title: "Mystery", filter: "/spacedom/genre/mystery" },
  { title: "Romance", filter: "/spacedom/genre/romance" },
  { title: "Sci-Fi", filter: "/spacedom/genre/sci-fi" },
  { title: "Thriller", filter: "/spacedom/genre/thriller" },
  { title: "War", filter: "/spacedom/genre/war" },
  { title: "Western", filter: "/spacedom/genre/western" },
];
