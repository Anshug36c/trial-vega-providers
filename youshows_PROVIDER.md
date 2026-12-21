# YouShows Provider

Provider for https://youshows.org/ (list item 217).
Verified live 2026-12-21.

## Catalog / search / meta / episodes

Next.js; own TMDB endpoint proxy /api/tmdb?endpoint=<path> with per-param query Site metadata is TMDB — catalog
shelves, genre browsing (page 1 movies /
page 2+ TV, daily-broadcast filtered), search,
detail metadata and TV episodes are driven
through the site's own TMDB gateway (verified
live). Post links use /movie/{id} and
/tv/{id}; stream links youshows:movie:{id},
youshows:tv:{id}:{season}:{episode},
youshows:menu:{id}.

## Streams

Own playback embeds not driven. Playback
resolves by TMDB id, in order:

1. CinePro (farm backend, verified live):
   `GET https://www.chillflix.pw/api/cinepro/sources?type=&tmdbId=[&season=&episode=]`
   signed proxy HLS; cold-title retries.
2. Jennifer (PunkFlix signed HLS) and Zendaya
   (Yenime DASH, skipped for downloads) —
   shared Cinezo-family fallbacks; both 403
   from the sandbox IP (known ban), CinePro
   is the verified path.

Settings: `includeSubtitles=true`,
`siteBaseUrl=""`, `apiBaseUrl=""` (site TMDB
gateway), `playerBaseUrl=""` (cinepro
`https://www.chillflix.pw`).

Tests: custom live harness `test-youshows-provider.js`
— ALL OK. Official `npm test -- youshows`: PASSED.
