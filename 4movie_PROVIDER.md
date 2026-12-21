# 4Movie Provider

Provider for https://4movie.in/ (list item #97).
Verified live 2026-12-21.

## Catalog / search / meta / episodes

4Movie is a Next.js site with a full TMDB
passthrough proxy at `4movie.in/api/tmdb/{path}`
(verified live): `trending/{all|movie|tv}/{day|week}`,
`movie/{popular|top_rated|now_playing}`,
`tv/top_rated`, `discover/{movie|tv}` (with_genres
and sort_by honored), `search/{multi|movie|tv}?query=`,
`{movie|tv}/{id}` (append_to_response honored),
`tv/{id}/season/{n}`. No client key is sent; the
proxy injects its own.

Shelves use the proxy's real sorts (8 shelves +
19 genre shelves; page 1 movies, page 2+ TV,
daily-broadcast genres filtered on TV). Post
links `/movie/{id}`, `/tv/{id}`; stream links
`4movie:movie:{id}`, `4movie:tv:{id}:{season}:{episode}`,
`4movie:menu:{id}`.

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
`apiBaseUrl=""` (`https://4movie.in/api/tmdb`),
`playerBaseUrl=""` (cinepro
`https://www.chillflix.pw`).

Tests: custom live harness `test-4movie-provider.js` —
ALL OK. Official `npm test -- 4movie`: PASSED 5/5.
