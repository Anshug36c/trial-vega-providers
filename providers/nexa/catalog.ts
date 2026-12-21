// Nexa — home-screen catalog rows.
//
// Rail filters map onto backend rail ids
// (GET /v1/rail?id={railId}&page=); genre/anime filters
// are TMDB-direct (see posts.ts). Verified live
// 2026-12-21.

export const catalog = [
  { title: "Trending This Week", filter: "/nexa/rail/trending-week" },
  { title: "In Theaters Now", filter: "/nexa/rail/in-theatres" },
  { title: "Acclaimed Films", filter: "/nexa/rail/acclaimed-films" },
  { title: "Currently Airing", filter: "/nexa/rail/airing-now" },
  { title: "Acclaimed Series", filter: "/nexa/rail/acclaimed-series" },
  { title: "IMDb Most Popular Movies", filter: "/nexa/rail/imdb-popular-movies" },
  { title: "RT Certified Fresh Movies", filter: "/nexa/rail/rt-certified-fresh-movies" },
  { title: "Anime", filter: "/nexa/anime" },
];

// Genre shelves (TMDB genre IDs per type; slug -> [movie, tv]).
export const genres = [
  { title: "Action", filter: "/nexa/genre/action" },
  { title: "Adventure", filter: "/nexa/genre/adventure" },
  { title: "Animation", filter: "/nexa/genre/animation" },
  { title: "Comedy", filter: "/nexa/genre/comedy" },
  { title: "Crime", filter: "/nexa/genre/crime" },
  { title: "Documentary", filter: "/nexa/genre/documentary" },
  { title: "Drama", filter: "/nexa/genre/drama" },
  { title: "Family", filter: "/nexa/genre/family" },
  { title: "Fantasy", filter: "/nexa/genre/fantasy" },
  { title: "History", filter: "/nexa/genre/history" },
  { title: "Horror", filter: "/nexa/genre/horror" },
  { title: "Kids", filter: "/nexa/genre/kids" },
  { title: "Music", filter: "/nexa/genre/music" },
  { title: "Mystery", filter: "/nexa/genre/mystery" },
  { title: "Romance", filter: "/nexa/genre/romance" },
  { title: "Sci-Fi", filter: "/nexa/genre/sci-fi" },
  { title: "Thriller", filter: "/nexa/genre/thriller" },
  { title: "War", filter: "/nexa/genre/war" },
  { title: "Western", filter: "/nexa/genre/western" },
];
