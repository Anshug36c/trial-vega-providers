# WolfTV Provider

Provider for https://wolftv.st/ (list item #61).
Verified live 2026-12-21.

## Catalog / search / meta / episodes

WolfTV is a Next.js site (Ghostflix-family template)
whose own origin proxies TMDB keylessly (empty
`api_key=` from the client):

`GET https://wolftv.st/api/tmdb/{path}`

TMDB-shaped paths (`trending/...`, `discover/...`,
`search/multi`, `movie/{id}`, `tv/{id}`,
`tv/{id}/season/{n}`), `append_to_response=credits`
works. The provider uses the proxy for
shelves/search/meta/episodes, with
News/Talk/Reality/Soap filtered in-code on TV rows.
Season 0 skipped.

Post links: `/movie/{tmdbId}`, `/tv/{tmdbId}` (numeric;
`/watch/play` is the site's player route).

Stream links are opaque: `wolftv:movie:{id}`,
`wolftv:tv:{id}:{season}:{episode}`; series meta uses
episodesLink `wolftv:menu:{id}`.

## Streams

Own playback relies on iframe embed servers (vidbolt
referenced in the bundle; `/watch/play` routes) — no
static m3u8 driven. Playback resolves by TMDB id, in
order:

1. CinePro (farm backend, verified live):
   `GET https://www.chillflix.pw/api/cinepro/sources?type=&tmdbId=[&season=&episode=]`
   signed proxy HLS; cold-title retries.
2. Jennifer (PunkFlix signed HLS) and Zendaya (Yenime
   DASH, skipped for downloads) — shared Cinezo-family
   fallbacks; both 403 from the sandbox IP (known ban),
   CinePro is the verified path.

Settings: `includeSubtitles=true`, `siteBaseUrl=""`,
`apiBaseUrl=""` (`https://wolftv.st/api/tmdb`),
`playerBaseUrl=""` (cinepro
`https://www.chillflix.pw`).

Tests: custom live harness `test-wolftv-provider.js` —
ALL OK. Official `npm test -- wolftv`: PASSED 5/5.
