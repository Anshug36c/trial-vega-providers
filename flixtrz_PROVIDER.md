# FlixTrz Provider

Provider for https://flixtrz.com/ (list item #171).
Verified live 2026-12-21.

## Catalog / search / meta / episodes

FlixTrz is a Vite SPA with its own TMDB route
API at `/api/tmdb/...` (server-side TMDB key,
verified live):

- `GET /api/tmdb/trending/{movie|tv}` (no window suffix)
- `GET /api/tmdb/discover/{movie|tv}?with_genres=&sort_by=&page=`
- `GET /api/tmdb/top_rated/{type}?page=`
- `GET /api/tmdb/search?q=&page=`
- `GET /api/tmdb/movie/{id}` / `tv/{id}` →
  `{detail:{...TMDB detail with credits}}`
- `GET /api/tmdb/tv/{id}/season/{n}` →
  raw TMDB season object

The provider maps template paths onto these
routes in `apiGet` (trending window dropped,
popular → discover popularity, top_rated route,
now_playing → discover primary_release_date,
search/multi → search?q=). Note: the TV detail
route omits imdb ids (the site app treats TV
imdb as nullable); movie details include
`imdb_id`. Post links `/movie/{id}`, `/tv/{id}`;
stream links `flixtrz:movie:{id}`,
`flixtrz:tv:{id}:{season}:{episode}`,
`flixtrz:menu:{id}`.

## Streams

Own playback (`/api/rebelone/resolve`, `/api/stream`)
not driven. Playback resolves by TMDB id, in order:

1. CinePro (farm backend, verified live):
   `GET https://www.chillflix.pw/api/cinepro/sources?type=&tmdbId=[&season=&episode=]`
   signed proxy HLS; cold-title retries.
2. Jennifer (PunkFlix signed HLS) and Zendaya
   (Yenime DASH, skipped for downloads) — shared
   Cinezo-family fallbacks; both 403 from the
   sandbox IP (known ban), CinePro is the
   verified path.

Settings: `includeSubtitles=true`, `siteBaseUrl=""`,
`apiBaseUrl=""` (`https://flixtrz.com/api/tmdb`),
`playerBaseUrl=""` (cinepro
`https://www.chillflix.pw`).

Tests: custom live harness `test-flixtrz-provider.js`
— ALL OK (series-imdb check relaxed: API omits
TV imdb). Official `npm test -- flixtrz`: PASSED.
