# Reeflix Provider

Provider for https://reeflix.st/ (list item #66).
Verified live 2026-12-21.

## Catalog / search / meta / episodes

Reeflix is a Next.js site with its own keyless content
API on the main origin (no TMDB proxy, no client key):

- Trending: `GET /content/content/trending?type={movie|tv}&period=day&page=&limit=`
- Browse: `GET /content/content/{movies|tv|anime}?sort={popularity|acclaimed|...}&page=&limit=&genre=&search=`
- Now playing: `GET /content/content/now-playing` (bare array)
- Detail: `GET /content/content/{movies|tv}/{tmdbId}` — rich
  payload (title/name, posterPath/backdropPath TMDB paths,
  overview, genreIds, imdbId/externalIds, voteAverage,
  cast[].person.name + character, seasons[])
- Season: `GET /content/content/tv/{tmdbId}/season/{n}` ->
  `{episodes:[{episodeNumber,name,overview,stillPath,...}]}`

Shelves map onto trending/browse endpoints; TV
News/Talk/Reality/Soap filtered in-code via genreIds
(multi-page fill). Search queries movies+tv browse with
`search=`. Meta genre names mapped from genreIds
locally (API returns ids only). Season 0 skipped.

Post links: `/movies/{tmdbId}`, `/shows/{tmdbId}`.

Stream links are opaque: `reeflix:movie:{id}`,
`reeflix:tv:{id}:{season}:{episode}`; series meta uses
episodesLink `reeflix:menu:{id}`.

## Streams

Own playback is server-mediated (server ranking by
priority/quality in the client bundle; no static m3u8
driven). Playback resolves by TMDB id, in order:

1. CinePro (farm backend, verified live):
   `GET https://www.chillflix.pw/api/cinepro/sources?type=&tmdbId=[&season=&episode=]`
   signed proxy HLS; cold-title retries.
2. Jennifer (PunkFlix signed HLS) and Zendaya (Yenime
   DASH, skipped for downloads) — shared Cinezo-family
   fallbacks; both 403 from the sandbox IP (known ban),
   CinePro is the verified path.

Settings: `includeSubtitles=true`, `siteBaseUrl=""`,
`apiBaseUrl=""` (`https://reeflix.st/content/content`),
`playerBaseUrl=""` (cinepro
`https://www.chillflix.pw`).

Tests: custom live harness `test-reeflix-provider.js` —
ALL OK. Official `npm test -- reeflix`: PASSED 4/0
(episodes step skipped on random movie; harness
covers episodes).
