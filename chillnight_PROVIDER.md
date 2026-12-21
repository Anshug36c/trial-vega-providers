# Chillnight Provider

Provider for https://chillnight.cc/ (list item #95).
Verified live 2026-12-21.

## Catalog / search / meta / episodes

Chillnight is a Vite SPA (verified live). Its bundle
calls TMDB directly with the public bundle key
`617919fc253d6c7eefb783ecab578144`
(verified working against api.themoviedb.org).
Catalog/search/meta/episodes use that key against
TMDB-direct (`https://api.themoviedb.org/3`),
same shape as the other TMDB-direct providers:
8 shelves + 19 genre shelves (page 1 movies,
page 2+ TV), daily-broadcast genres filtered on
TV. Post links `/movie/{id}`, `/tv/{id}`; stream
links `chillnight:movie:{id}`,
`chillnight:tv:{id}:{season}:{episode}`,
`chillnight:menu:{id}`.

A Turnstile widget gates the site's own playback
token (`/api/media/viewer-token`); catalog/search
are unaffected and own playback embeds are not
driven.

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

Tests: custom live harness `test-chillnight-provider.js` —
ALL OK. Official `npm test -- chillnight`: PASSED 4/0
(episodes step skipped on random movie; harness
covers episodes).
