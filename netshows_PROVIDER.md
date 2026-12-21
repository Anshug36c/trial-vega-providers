# Netshows Provider

Provider for https://netshows.xyz/ (list item #216).
Verified live 2026-12-21.

## Catalog / search / meta / episodes

Netshows is a Next.js app whose TMDB access goes
through its endpoint proxy (verified live):

`GET /api/tmdb?endpoint=<urlencoded "/path?query">`

The whole TMDB path INCLUDING its query string
is embedded in the `endpoint` parameter
(e.g. `endpoint=/search/multi?query=dune&page=1`);
separate `&page=` params are ignored by this
server. Full passthrough verified: trending,
discover (with_genres/sort_by), search/multi,
detail with append_to_response (external_ids
included), seasons. Post links `/movie/{id}`,
`/tv/{id}`; stream links `netshows:movie:{id}`,
`netshows:tv:{id}:{season}:{episode}`,
`netshows:menu:{id}`.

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
`siteBaseUrl=""`, `apiBaseUrl=""`
(`https://netshows.xyz/api/tmdb`),
`playerBaseUrl=""` (cinepro
`https://www.chillflix.pw`).

Tests: custom live harness `test-netshows-provider.js`
— ALL OK. Official `npm test -- netshows`: PASSED
(episodes step skipped on random movie; harness
covers episodes).
