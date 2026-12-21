# TaroFlix Provider

Provider for https://taroflix.net/ (list item #93).
Verified live 2026-12-21.

## Catalog / search / meta / episodes

TaroFlix is a Next.js site whose bundle calls TMDB
direct (`https://api.themoviedb.org/3` with bundled
api_key `61e2290429798c561450eb56b26de19b`,
verified live). The provider uses TMDB-direct
shelves/search/meta/episodes with the daily-genre
filter, exactly like the Ghostflix-family providers.

Post links `/movie/{id}`, `/tv/{id}`; stream links
`taroflix:movie:{id}`, `taroflix:tv:{id}:{season}:{episode}`,
`taroflix:menu:{id}`.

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

Tests: custom live harness `test-taroflix-provider.js` —
ALL OK. Official `npm test -- taroflix`: PASSED 4/0
(episodes step skipped on random movie; harness
covers episodes).
