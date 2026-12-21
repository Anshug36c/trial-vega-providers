# CinemaOS Provider

Provider for https://cinemaos.in/ (list item #105).
Verified live 2026-12-21. (The .live/.tech/.me
mirrors are behind a Cloudflare challenge and
return 403 to non-browser clients.)

## Catalog / search / meta / episodes

CinemaOS is a Next.js site with an action proxy
at `cinemaos.in/api/tmdb?requestID=...`
(verified live, keyless):

- Shelves: `trendingMovie/trendingTv`,
  `popularMovie/popularTv` (sortBy),
  `topRatedMovie/topRatedTv`, `latestMovie`,
  `trending(-region)`.
- Filters: `filterMovie/filterTv` with
  `genreKeywords=<tmdb genre id>`, `sortBy`,
  `original_language`, `page` — genre and anime
  (16 + ja) shelves use these; items carry
  `genre_ids` for the client-side daily filter.
- Search: `searchMulti&query=&page=`.
- Detail: `movieData/tvData&id=` (full TMDB
  detail incl. imdb/external_ids, credits,
  seasons[] for TV).
- Episodes: `tvEpisodes&id=&season=` (TMDB
  season shape).

Post links `/movie/{id}`, `/tv/{id}`; stream
links `cinemaos:movie:{id}`,
`cinemaos:tv:{id}:{season}:{episode}`,
`cinemaos:menu:{id}`.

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
`apiBaseUrl=""` (`https://cinemaos.in/api`),
`playerBaseUrl=""` (cinepro
`https://www.chillflix.pw`).

Tests: custom live harness `test-cinemaos-provider.js` —
ALL OK. Official `npm test -- cinemaos`: PASSED 4/0
(episodes step skipped on random movie; harness
covers episodes).
