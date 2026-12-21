// Internet Archive — home-screen catalog rows.
//
// The `filter` strings are opaque keys understood by posts.ts, which maps
// each key to an Internet Archive AdvancedSearch query + sort order.
// (Plain `mediatype:movies` alone returns ~18M mostly uncurated uploads,
// so every row is scoped to a curated IA collection.)
//
// Verified against https://archive.org/advancedsearch.php on 2026-12-21:
//   collection:feature_films        -> ~30,717 items
//   collection:moviesandfilms       -> ~114,532 items
//   collection:animationandcartoons -> ~16,580 items
//   collection:prelinger            -> ~10,584 items
export const catalog = [
  { title: "Featured Movies", filter: "/ia/featured" },
  { title: "Most Downloaded", filter: "/ia/most-downloaded" },
  { title: "Animation & Cartoons", filter: "/ia/animation" },
  { title: "Prelinger Documentaries", filter: "/ia/prelinger" },
  { title: "Recently Added", filter: "/ia/recent" },
];

// Genre rows: feature films narrowed by IA `subject:` (see posts.ts).
export const genres = [
  { title: "Action", filter: "/ia/genre/action" },
  { title: "Comedy", filter: "/ia/genre/comedy" },
  { title: "Drama", filter: "/ia/genre/drama" },
  { title: "Horror", filter: "/ia/genre/horror" },
  { title: "Crime", filter: "/ia/genre/crime" },
  { title: "Mystery", filter: "/ia/genre/mystery" },
  { title: "Romance", filter: "/ia/genre/romance" },
  { title: "Science Fiction", filter: "/ia/genre/science-fiction" },
  { title: "War", filter: "/ia/genre/war" },
  { title: "Western", filter: "/ia/genre/western" },
  { title: "Documentary", filter: "/ia/genre/documentary" },
];
