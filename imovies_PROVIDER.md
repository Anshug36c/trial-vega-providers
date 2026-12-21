# iMovies Provider

Provider for https://imovies.st/ (list item #75).
Verified live 2026-12-21.

## Catalog / search / meta / episodes

iMovies is a Next.js site (mirrors imovies.st) with
a keyless TMDB proxy at `imovies.st/api/tmdb`.
Verified live behavior:

- `GET /api/tmdb/{movie|tv}/{popular|top_rated|now_playing|upcoming|on_the_air|airing_today}?page=`
  → `{results}` — **but `page` is ignored** (always
  page 1, `page:1` in body), and genre/discover
  params are ignored (no discover endpoint).
- `GET /api/tmdb/search?q=&type={movie|tv}&page=`
  → bare TMDB item array; paging works.
- `GET /api/tmdb/{movie|tv}/{id}` → full TMDB
  detail (movie has top-level `imdb_id`; TV has
  `external_ids.imdb_id`, `seasons[]`).
- `GET /api/tmdb/tv/{id}/season/{n}` →
  `{episodes:[...]}` (Season 0 skipped).

Because the proxy cannot page list routes, catalog
shelves/genre/anime use TMDB-direct (bundle key,
proper paging + discover filters + daily-genre
filter on TV), while search/meta/episodes use the
site proxy. Search merges movie+TV array results
on page 1. Post links `/movie/{id}`, `/tv/{id}`;
stream links `imovies:movie:{id}`,
`imovies:tv:{id}:{season}:{episode}`,
`imovies:menu:{id}`.

## Streams

Own playback is server-mediated (media.imovies.st)
/embed pages — no static m3u8 driven. Playback
resolves by TMDB id, in order:

1. CinePro (farm backend, verified live):
   `GET https://www.chillflix.pw/api/cinepro/sources?type=&tmdbId=[&season=&episode=]`
   signed proxy HLS; cold-title retries.
2. Jennifer (PunkFlix signed HLS) and Zendaya (Yenime
   DASH, skipped for downloads) — shared Cinezo-family
   fallbacks; both 403 from the sandbox IP (known ban),
   CinePro is the verified path.

Settings: `includeSubtitles=true`, `siteBaseUrl=""`,
`apiBaseUrl=""` (`https://imovies.st/api/tmdb`),
`playerBaseUrl=""` (cinepro
`https://www.chillflix.pw`).

Tests: custom live harness `test-imovies-provider.js` —
ALL OK. Official `npm test -- imovies`: PASSED 4/0
(episodes step skipped on random movie; harness
covers episodes).
