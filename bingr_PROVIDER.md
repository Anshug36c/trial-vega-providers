# Bingr Provider

Provider for https://bingr.st/home (list item #70).
Verified live 2026-12-21.

## Catalog / search

Bingr has its own keyless API (fallbacks
api.bingr.one / api.bingr.ac):

`GET https://api.bingr.st/api/{path}`

- Discover: `/discover/movie?genre=&sort_by=&min_votes=&page=`,
  `/discover/tv?with_genres=&sort_by=&min_votes=&page=`
  -> `{page,total_pages,results:[lite]}` where lite =
  `{id,type,title,year,poster(w500 URL),backdrop,
  backdrop_original,rating,overview}`.
- Search: `/search?q=&page=` -> same shape (results
  with type "anime" carry AniList ids and are skipped).

There is no trending endpoint; Trending shelves use
the popularity discover feed (same as Popular).
Lite items carry no genre_ids/original_language, so
no in-code daily-genre filter is possible.

Post links: `/movie/{tmdbId}`, `/tv/{tmdbId}`.

Stream links are opaque: `bingr:movie:{id}`,
`bingr:tv:{id}:{season}:{episode}`; series meta uses
episodesLink `bingr:menu:{id}`.

## Meta / episodes

- Detail: `GET /details/{movie|tv}/{tmdbId}?v=1` ->
  rich payload (title, overview, poster/backdrop
  URLs, rating, release_date, genres by name,
  cast[{name,character,photo}], imdb_id, runtime,
  seasons[{season,name,episodes:count}]).
- Episodes: `GET /episodes/{tmdbId}/{season}` ->
  `{season, episodes:[{episode,title,overview,still,
  air_date,rating}]}`. Season 0 skipped.

## Streams

Own playback resolves server-side to iframe embeds
(vidly.pro etc.); no static m3u8 driven. Playback
resolves by TMDB id, in order:

1. CinePro (farm backend, verified live):
   `GET https://www.chillflix.pw/api/cinepro/sources?type=&tmdbId=[&season=&episode=]`
   signed proxy HLS; cold-title retries.
2. Jennifer (PunkFlix signed HLS) and Zendaya (Yenime
   DASH, skipped for downloads) — shared Cinezo-family
   fallbacks; both 403 from the sandbox IP (known ban),
   CinePro is the verified path.

Settings: `includeSubtitles=true`, `siteBaseUrl=""`,
`apiBaseUrl=""` (`https://api.bingr.st/api`),
`playerBaseUrl=""` (cinepro
`https://www.chillflix.pw`).

Tests: custom live harness `test-bingr-provider.js` —
ALL OK. Official `npm test -- bingr`: PASSED 5/5.
