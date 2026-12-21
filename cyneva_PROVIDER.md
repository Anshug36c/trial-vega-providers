# Cyneva Provider

Provider for https://cyneva.space/ (list item #119).
Verified live 2026-12-21.

## Catalog / search / meta / episodes

Cyneva is a Vite SPA with its own media API at
`api.cyneva.space/api/v1` (verified live):

- `GET /catalog/trending?type=&window=week&page=`
- `GET /catalog/discover?type=&page=&sortBy=&genreId=`
  (sortBy enum: `popularity.desc`, `vote_average.desc`,
  `primary_release_date.desc`, `first_air_date.desc`;
  also `originalLanguage`)
- `GET /catalog/movies` → `{hero, rails:{popularMovies,
  topRatedCinema, ...}}` (page-1 shelves)
- `GET /search?q=&page=`
- `GET /titles/{type}/{id}` — rich detail
  (genres, cast, rating, imdbId, seasons[] for TV)
- `GET /titles/tv/{id}/season/{n}` — `{episodes:[...]}`

Lite items carry `genreIds` (daily-broadcast
genres filtered client-side on TV). Post links
`/movie/{id}`, `/tv/{id}`; stream links
`cyneva:movie:{id}`, `cyneva:tv:{id}:{season}:{episode}`,
`cyneva:menu:{id}`.

## Streams

Own playback (`/api/v1/streams/...`) not driven.
Playback resolves by TMDB id, in order:

1. CinePro (farm backend, verified live):
   `GET https://www.chillflix.pw/api/cinepro/sources?type=&tmdbId=[&season=&episode=]`
   signed proxy HLS; cold-title retries.
2. Jennifer (PunkFlix signed HLS) and Zendaya (Yenime
   DASH, skipped for downloads) — shared Cinezo-family
   fallbacks; both 403 from the sandbox IP (known ban),
   CinePro is the verified path.

Settings: `includeSubtitles=true`, `siteBaseUrl=""`,
`apiBaseUrl=""` (`https://api.cyneva.space/api/v1`),
`playerBaseUrl=""` (cinepro
`https://www.chillflix.pw`).

Tests: custom live harness `test-cyneva-provider.js`
— ALL OK. Official `npm test -- cyneva`: PASSED
(episodes step skipped on random movie; harness
covers episodes).
