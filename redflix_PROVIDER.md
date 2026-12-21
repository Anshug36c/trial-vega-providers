# Redflix Provider

Provider for https://redflix.ac/ (list item #60).
Verified live 2026-12-21.

## Catalog / search / meta / episodes

Redflix is a Next.js site (Ghostflix-family template)
whose own origin proxies TMDB keylessly (empty
`api_key=` from the client):

`GET https://redflix.ac/api/tmdb/{path}`

TMDB-shaped paths (`trending/...`, `discover/...`,
`search/multi`, `movie/{id}`, `tv/{id}`,
`tv/{id}/season/{n}`), `append_to_response=credits`
works. The provider uses the proxy for
shelves/search/meta/episodes, with
News/Talk/Reality/Soap filtered in-code on TV rows.
Season 0 skipped.

Post links: `/play?id={tmdbId}&type={movie|tv}` (the
site's playback route; direct `/movie/{id}` detail
pages return HTTP 410). Meta parses both shapes.

Stream links are opaque: `redflix:movie:{id}`,
`redflix:tv:{id}:{season}:{episode}`; series meta uses
episodesLink `redflix:menu:{id}`.

## Streams

Own playback is a picker of iframe embeds (vidrift,
playapi, cinezo player, vidbolt) — no static m3u8.
Playback resolves by TMDB id, in order:

1. CinePro (farm backend, verified live):
   `GET https://www.chillflix.pw/api/cinepro/sources?type=&tmdbId=[&season=&episode=]`
   signed proxy HLS; cold-title retries.
2. Jennifer (PunkFlix signed HLS) and Zendaya (Yenime
   DASH, skipped for downloads) — shared Cinezo-family
   fallbacks; both 403 from the sandbox IP (known ban),
   CinePro is the verified path.

Settings: `includeSubtitles=true`, `siteBaseUrl=""`,
`apiBaseUrl=""` (`https://redflix.ac/api/tmdb`),
`playerBaseUrl=""` (cinepro
`https://www.chillflix.pw`).

Tests: custom live harness `test-redflix-provider.js` —
ALL OK. Official `npm test -- redflix`: PASSED 5/5.
