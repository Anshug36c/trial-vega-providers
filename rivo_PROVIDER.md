# Rivo Provider

Provider for https://rivo.st/ (list item #92).
Verified live 2026-12-21.

## Catalog / search / meta / episodes

Rivo is a Next.js site with a keyless API at
`rivo.st/api` (verified live):

- `GET /api/discover/{movie|tv}?page=` →
  `{page,results:[{id,type,title,poster,backdrop
  (TMDB paths),overview,date,rating,votes,
  genreIds,popularity}]}` (sort/genre params
  ignored).
- `GET /api/search?q=&page=` →
  `{page,total_pages,total_results,media:[lite]}`.
- `GET /api/details/{type}/{id}` → rich detail:
  poster/backdrop/logo TMDB paths,
  `genres[{id,name}]`, `cast[{name,role}]`,
  numeric `rating`, `imdbId`, `originalLanguage`,
  TV `seasons[]` + `numberOfSeasons`.
- `GET /api/tv/{id}/season/{n}` → TMDB-standard
  season object with `episodes[]`.

Shelves page through discover (offsets differ
from Trending since no sort param exists).
Genre/anime shelves scan discover pages filtering
by `genreIds`; daily-broadcast genres filtered on
TV. Post links `/movie/{id}`, `/tv/{id}`; stream
links `rivo:movie:{id}`, `rivo:tv:{id}:{season}:{episode}`,
`rivo:menu:{id}`.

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
`apiBaseUrl=""` (`https://rivo.st/api`),
`playerBaseUrl=""` (cinepro
`https://www.chillflix.pw`).

Tests: custom live harness `test-rivo-provider.js` —
ALL OK. Official `npm test -- rivo`: PASSED 5/5.
