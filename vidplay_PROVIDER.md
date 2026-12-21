# VidPlay Provider

Provider for https://vidplay.to/ (list item #109).
Verified live 2026-12-21.

## Catalog / search / meta / episodes

VidPlay is an Expo (React Native Web) app whose
bundle calls TMDB directly with the public bundle
key `3dad22d2c1a95c5a3ae50e086423de85`
(verified working against api.themoviedb.org).
Catalog/search/meta/episodes use that key against
TMDB-direct (`https://api.themoviedb.org/3`),
same shape as the other TMDB-direct providers:
8 shelves + 19 genre shelves (page 1 movies,
page 2+ TV), daily-broadcast genres filtered on
TV. Post links `/movie/{id}`, `/tv/{id}`; stream
links `vidplay:movie:{id}`,
`vidplay:tv:{id}:{season}:{episode}`,
`vidplay:menu:{id}`.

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
`apiBaseUrl=""` (`https://api.themoviedb.org/3`),
`playerBaseUrl=""` (cinepro
`https://www.chillflix.pw`).

Tests: custom live harness `test-vidplay-provider.js` —
ALL OK. Official `npm test -- vidplay`: PASSED 5/5.
