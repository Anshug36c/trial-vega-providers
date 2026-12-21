# Cineruv Provider

Provider for https://cineruv.website/ (list item #116).
Verified live 2026-12-21.

## Catalog / search / meta / episodes

Cineruv is a Vite SPA with its own media API at
`api.cineruv.website/api` (verified live):

- `GET /api/media/trending?type=&time=week&page=`
- `GET /api/media/popular?type=&page=`
- `GET /api/media/top-rated?type=&page=`
- `GET /api/media/discover?type=&genre=<tmdb id>&page=`
  (genre filter honored; `anime=true` for anime)
- `GET /api/media/search?q=&page=`
- `GET /api/media/{type}/{id}` — rich detail
  (full poster/backdrop URLs, genres, cast,
  rating, imdbId, seasons[] for TV)
- `GET /api/media/tv/{id}/season/{n}` —
  `{episodes:[{episodeNumber,name,overview,stillUrl}]}`

Lite items carry `genreIds` (daily-broadcast
genres filtered client-side on TV). Post links
`/movie/{id}`, `/tv/{id}`; stream links
`cineruv:movie:{id}`, `cineruv:tv:{id}:{season}:{episode}`,
`cineruv:menu:{id}`.

## Streams

Own playback resolves embed pages — no static
m3u8 driven. Playback resolves by TMDB id, in order:

1. CinePro (farm backend, verified live):
   `GET https://www.chillflix.pw/api/cinepro/sources?type=&tmdbId=[&season=&episode=]`
   signed proxy HLS; cold-title retries.
2. Jennifer (PunkFlix signed HLS) and Zendaya (Yenime
   DASH, skipped for downloads) — shared Cinezo-family
   fallbacks; both 403 from the sandbox IP (known ban),
   CinePro is the verified path.

Settings: `includeSubtitles=true`, `siteBaseUrl=""`,
`apiBaseUrl=""` (`https://api.cineruv.website/api`),
`playerBaseUrl=""` (cinepro
`https://www.chillflix.pw`).

Tests: custom live harness `test-cineruv-provider.js` —
ALL OK. Official `npm test -- cineruv`: PASSED 4/0
(episodes step skipped on random movie; harness
covers episodes).
