# GreyBox Provider

Provider for https://www.greyboxtv.stream/ (list item #100).
Verified live 2026-12-21.

## Catalog / search / meta / episodes

GreyBox is a server-rendered Next.js site
(verified live):

- List pages carry `gx-card` cards (data-id/
  data-type, title in `.gx-card-title`, TMDB w342
  poster): `/movies`, `/movies/top-rated`, `/tv`,
  `/anime` — all page via `?page=N`. Home shelves
  (Trending Now / Popular Movies / Top Rated
  Movies / Award Winning Movies) are parsed by
  heading slice. No genre pages exist
  (`?genre=` ignored) — genre shelves use
  TMDB-direct discover as fallback.
- Search is JSON: `GET /api/search?q=&page=` →
  `{results:[{id,mediaType,title,posterPath,...}]}`.
- Detail pages `/movie/{id}`, `/tv/{id}` carry
  JSON-LD (name, description, image, genre list,
  aggregateRating, actor names); IMDb id / rating /
  cast filled best-effort via TMDB-direct.
- Episodes come from TMDB-direct season walks
  (detail SSR exposes only season-1 watch links;
  seasons/episodes are TMDB-standard).

Post links `/movie/{id}`, `/tv/{id}`; stream
links `greybox:movie:{id}`,
`greybox:tv:{id}:{season}:{episode}`,
`greybox:menu:{id}`.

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

Tests: custom live harness `test-greybox-provider.js` —
ALL OK. Official `npm test -- greybox`: PASSED 4/0
(episodes step skipped on random movie; harness
covers episodes).
