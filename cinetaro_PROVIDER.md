# Cinetaro Provider

Provider for https://cinetaro.mov/ (list item #94).
Verified live 2026-12-21.

## Catalog / search / meta / episodes

Cinetaro is a server-rendered PHP site with no
JSON API (verified live):

- List pages carry `flw-item` cards linking
  `/details/{id}?m` (movie) or `?tv` (tv):
  `/movie/movie`, `/movie/most-popular`,
  `/movie/top-rated`, `/movie/tv-series`,
  `/genre/{slug}`, `/search?keyword=` — all page
  via `?page=N`. Movie pages carry a few `?tv`
  sidebar cards (filtered out); genre pages are
  movie-heavy, so TV genre shelves scan several
  pages (empty scans fall back to TMDB-direct).
- Home shelves "Trending" and "Latest Releases"
  are parsed by heading slice.
- Detail pages `/details/{id}?m|?tv`: og:title
  (suffix stripped), og:description/image, and
  JSON-LD (name, description, image, genre list).
  IMDb id / rating / cast filled best-effort via
  TMDB-direct.
- Episodes: the watch page
  `/watch/{id}?tv&s={n}&ep=1` lists season links
  (`/watch/{id}?s={n}&ep=1`, class `os-item`) and
  episode anchors (`ep-item`, `data-id=
  "{id}-{season}-{episode}"`, name in
  `.ep-name[data-title]`). Stills/overviews merged
  best-effort from TMDB-direct season data.

Post links `/movie/{id}`, `/tv/{id}`; stream
links `cinetaro:movie:{id}`,
`cinetaro:tv:{id}:{season}:{episode}`,
`cinetaro:menu:{id}`.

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
`apiBaseUrl=""` (mirror override),
`playerBaseUrl=""` (cinepro
`https://www.chillflix.pw`).

Tests: custom live harness `test-cinetaro-provider.js` —
ALL OK. Official `npm test -- cinetaro`: PASSED 5/5.
