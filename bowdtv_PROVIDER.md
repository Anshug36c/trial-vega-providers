# BowdTV Provider

Provider for https://bowdtv.com/ (list item #101).
Verified live 2026-12-21.

## Catalog / search / meta / episodes

BowdTV is an Expo (React Native Web) live-TV +
VOD app (verified live). Its VOD catalog is
TMDB-driven in-app: the web bundle calls TMDB
directly (`api.themoviedb.org/3`, key injected
via app config — not present in the web chunks),
and gates playback server-side via
`api.bowdtv.com/api/v1/vod/{type}/{id}/streams`
(behind a freely issuable anonymous token from
`auth.bowdtv.com/api/auth/anonymous/token`,
15-min scope=catalog JWT). The `/api/v1/search`
endpoint only searches live channels/EPG.

This provider mirrors the app's architecture:
catalog/search/meta/episodes use TMDB-direct
(8 shelves + 19 genre shelves; page 1 movies,
page 2+ TV, daily-broadcast genres filtered on
TV). Post links `/movie/{id}`, `/tv/{id}`; stream
links `bowdtv:movie:{id}`,
`bowdtv:tv:{id}:{season}:{episode}`,
`bowdtv:menu:{id}`.

## Streams

Own playback resolves embed/delivery pages —
no static m3u8 driven. Playback resolves by
TMDB id, in order:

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

Tests: custom live harness `test-bowdtv-provider.js` —
ALL OK. Official `npm test -- bowdtv`: PASSED 5/5.
