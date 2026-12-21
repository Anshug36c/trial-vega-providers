# Moonflix Provider

Provider for https://moonflix.website/ (list item #89).
Verified live 2026-12-21.

## Catalog / search / meta / episodes

Moonflix is a Vite SPA whose bundle calls TMDB
direct (`https://api.themoviedb.org/3` with bundled
api_key `b85ea590b2ffd2a8d04e068fc069001e`,
verified live). The provider uses TMDB-direct
shelves/search/meta/episodes with the daily-genre
filter, exactly like the Ghostflix-family providers.

Post links `/movie/{id}`, `/tv/{id}` (site routes
are `/movie/:slug`, `/tv/:slug`); stream links
`moonflix:movie:{id}`, `moonflix:tv:{id}:{season}:{episode}`,
`moonflix:menu:{id}`.

## Streams

Own playback (/watch embeds) — no static m3u8
driven. Playback resolves by TMDB id, in order:

1. CinePro (farm backend, verified live):
   `GET https://www.chillflix.pw/api/cinepro/sources?type=&tmdbId=[&season=&episode=]`
   signed proxy HLS; cold-title retries.
2. Jennifer (PunkFlix signed HLS) and Zendaya (Yenime
   DASH, skipped for downloads) — shared Cinezo-family
   fallbacks; both 403 from the sandbox IP (known ban),
   CinePro is the verified path.

Settings: `includeSubtitles=true`, `siteBaseUrl=""`,
`apiBaseUrl=""` (`https://api.themoviedb.org/3`),
`playerBaseUrl=""` (cinepro
`https://www.chillflix.pw`).

Tests: custom live harness `test-moonflix-provider.js` —
ALL OK. Official `npm test -- moonflix`: PASSED 4/0
(episodes step skipped on random movie; harness
covers episodes).
