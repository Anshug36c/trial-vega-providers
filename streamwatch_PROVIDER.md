# StreamWatch Provider

Provider for https://streamwatch.online/ (list item 151).
Verified live 2026-12-21.

## Catalog / search / meta / episodes

P-Stream app; TMDB via bundle read-token (v3 aud key) Site metadata is TMDB — catalog
shelves, genre browsing (page 1 movies /
page 2+ TV, daily-broadcast filtered), search,
detail metadata and TV episodes are driven
TMDB-direct with the site's own bundle TMDB
key (verified live). Post links use
/movie/{id} and /tv/{id}; stream links
streamwatch:movie:{id}, streamwatch:tv:{id}:{season}:{episode},
streamwatch:menu:{id}.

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

Tests: custom live harness `test-streamwatch-provider.js`
— ALL OK. Official `npm test -- streamwatch`: PASSED.
