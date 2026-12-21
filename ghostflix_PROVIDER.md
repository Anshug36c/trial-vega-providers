# Ghostflix Provider

Provider for https://ghostflix.st/ (list item #59).
Verified live 2026-12-21.

## Catalog / search / meta / episodes

Ghostflix is a Next.js site whose own origin proxies
TMDB keylessly (client sends an empty `api_key=`; the
proxy injects its key server-side):

`GET https://ghostflix.st/api/tmdb/{path}`

TMDB-shaped paths (`trending/...`, `discover/...`,
`search/multi`, `movie/{id}`, `tv/{id}`,
`tv/{id}/season/{n}`), `append_to_response=credits`
works through the proxy. (The separate
`api.ghostflix.st` host serves auth/user APIs only —
`/api/tmdb/*` there 404s.) The provider uses the proxy
for shelves/search/meta/episodes, with
News/Talk/Reality/Soap filtered in-code on TV rows.
Season 0 skipped.

Post links: `/movie/{tmdbId}`, `/tv/{tmdbId}`.

Stream links are opaque: `ghostflix:movie:{id}`,
`ghostflix:tv:{id}:{season}:{episode}`; series meta uses
episodesLink `ghostflix:menu:{id}`.

## Streams

Own playback is a picker of iframe embeds (vidbolt,
vidly, vidcore, vidrift, vidstuck, vidqueen, videasy,
cinezo player, playapi) — no static m3u8. Playback
resolves by TMDB id, in order:

1. CinePro (farm backend, verified live):
   `GET https://www.chillflix.pw/api/cinepro/sources?type=&tmdbId=[&season=&episode=]`
   signed proxy HLS; cold-title retries.
2. Jennifer (PunkFlix signed HLS) and Zendaya (Yenime
   DASH, skipped for downloads) — shared Cinezo-family
   fallbacks; both 403 from the sandbox IP (known ban),
   CinePro is the verified path.

Settings: `includeSubtitles=true`, `siteBaseUrl=""`,
`apiBaseUrl=""` (`https://ghostflix.st/api/tmdb`),
`playerBaseUrl=""` (cinepro
`https://www.chillflix.pw`).

Tests: custom live harness `test-ghostflix-provider.js`
— ALL OK (proxy shelves with daily filtering, search,
meta, episodes, CinePro Rive HLS for Dune: Part Two and
GoT S1E1). Official `npm test -- ghostflix`:
catalog/posts/meta/stream PASS (episodes step skipped
on a randomly-picked movie; custom harness covers
episodes).
