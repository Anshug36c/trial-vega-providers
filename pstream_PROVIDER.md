# PStream Provider

Provider for https://pstream.site/ (list item 152).
Verified live 2026-12-21.

## Catalog / search / meta / episodes

P-Stream app; TMDB via bundle read-token (v3 aud key) Site metadata is TMDB — catalog
shelves, genre browsing (page 1 movies /
page 2+ TV, daily-broadcast filtered), search,
detail metadata and TV episodes are driven
TMDB-direct with the site's own bundle TMDB
key (verified live). Post links use
/movie/{id} and /tv/{id}; stream links
pstream:movie:{id}, pstream:tv:{id}:{season}:{episode},
pstream:menu:{id}.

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
`siteBaseUrl=""`, `apiBaseUrl=""` (TMDB-direct),
`playerBaseUrl=""` (cinepro
`https://www.chillflix.pw`).

Tests: custom live harness `test-pstream-provider.js`
— ALL OK. Official `npm test -- pstream`: PASSED.
