// Vumeto — home-screen catalog rows.
//
// The `filter` strings are opaque keys understood by posts.ts, which
// maps each key onto the site's JSON API (vumeto.live/api/...,
// verified live 2026-12-21).

export const catalog = [
  { title: "Trending Now", filter: "/vumeto/trending" },
  { title: "Spotlight", filter: "/vumeto/spotlight" },
  { title: "Popular Movies", filter: "/vumeto/popular-movies" },
  { title: "Marvel", filter: "/vumeto/marvel" },
  { title: "Anime", filter: "/vumeto/anime" },
  { title: "Series", filter: "/vumeto/series" },
  { title: "Top Picks", filter: "/vumeto/top-picks" },
];

// Genre shelves (values are TMDB genre *names*, matching the items'
// genre strings from the API).
export const genres = [
  { title: "Action", filter: "/vumeto/genre/Action" },
  { title: "Adventure", filter: "/vumeto/genre/Adventure" },
  { title: "Animation", filter: "/vumeto/genre/Animation" },
  { title: "Comedy", filter: "/vumeto/genre/Comedy" },
  { title: "Crime", filter: "/vumeto/genre/Crime" },
  { title: "Documentary", filter: "/vumeto/genre/Documentary" },
  { title: "Drama", filter: "/vumeto/genre/Drama" },
  { title: "Family", filter: "/vumeto/genre/Family" },
  { title: "Fantasy", filter: "/vumeto/genre/Fantasy" },
  { title: "History", filter: "/vumeto/genre/History" },
  { title: "Horror", filter: "/vumeto/genre/Horror" },
  { title: "Music", filter: "/vumeto/genre/Music" },
  { title: "Mystery", filter: "/vumeto/genre/Mystery" },
  { title: "Romance", filter: "/vumeto/genre/Romance" },
  { title: "Science Fiction", filter: "/vumeto/genre/Science%20Fiction" },
  { title: "Thriller", filter: "/vumeto/genre/Thriller" },
  { title: "War", filter: "/vumeto/genre/War" },
  { title: "Western", filter: "/vumeto/genre/Western" },
];
