# Dulo Provider

Provider for https://dulo.foo/ (list item #64,
`dulo.mov` redirects here). Verified live 2026-12-21.

## Catalog / search / meta / episodes

Dulo is a SvelteKit SPA sharing the Catflix
template's open TMDB proxy worker (published in the
site's config, keyless):

`GET https://epfopf2vba.chandlerjaramillojxcs.workers.dev/3/{tmdb-path}`

Standard TMDB paths (discover genres,
trending, search/multi, detail incl.
`append_to_response=credits`, season). TV
News/Talk/Reality/Soap filtered in-code; season 0
skipped.

Post links: `/watch/movie/{tmdbId}`,
`/watch/tv/{tmdbId}?s=1&e=1` (the site's watch routes;
meta parses both shapes).

Stream links are opaque: `dulo:movie:{id}`,
`dulo:tv:{id}:{season}:{episode}`; series meta uses
episodesLink `dulo:menu:{id}`.

## Streams

Own playback: zcdn workers
(`zcdn1-3…workers.dev/cdn?tmdb=&type=[&season=&episode=]`,
JSON `{ready,url}`) behind a Cap proof-of-work layer
(401 `cap_required`; the browser solves it through
`doolo.dulo.foo` `capFetch`) — NOT driven (same class
as Catflix). Playback resolves by TMDB id:

1. CinePro (farm backend, verified live):
   `GET https://www.chillflix.pw/api/cinepro/sources?type=&tmdbId=[&season=&episode=]`
   signed proxy HLS; cold-title retries.
2. Jennifer (PunkFlix signed HLS) and Zendaya (Yenime
   DASH, skipped for downloads) — shared Cinezo-family
   fallbacks; both 403 from the sandbox IP (known ban),
   CinePro is the verified path.

Settings: `includeSubtitles=true`, `siteBaseUrl=""`
(`dulo.foo`), `apiBaseUrl=""` (TMDB proxy `/3`),
`playerBaseUrl=""` (cinepro
`https://www.chillflix.pw`), `tmdbBaseUrl=""`
(TMDB proxy), `tmdbApiKey=""` (only used when
pointing at official TMDB).

Tests: custom live harness `test-dulo-provider.js` —
ALL OK. Official `npm test -- dulo`: PASSED 4/0
(episodes step skipped on random movie; harness
covers episodes).
