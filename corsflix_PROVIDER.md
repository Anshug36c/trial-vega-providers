# CorsFlix Provider

Provider for https://watch.corsflix.net/ (list item #48).
Verified live 2026-12-21.

## Catalog / search / meta / episodes

The Next.js site proxies TMDB keylessly under `/api`:

- `GET /api/search/query?query=` -> TMDB search results
  (used for search; UI shows page 1 only)
- `GET /api/movie/{id}?append_to_response=...` (meta)
- `GET /api/tv/{id}?append_to_response=...` (meta)
- `GET /api/tv/{id}/season/{n}` -> `{ episodes }`

Catalog shelves use TMDB directly (public bundle key) so
News/Talk/Reality/Soap can be filtered in-code on TV
rows; the site's `/search` and `/tv/search` SSR pages
mirror TMDB discover params. Season 0 skipped.

Post links: `/movies/{id}`, `/tv/{id}` (the site's
`/{movies|tv}/{id}-{slug}` route splits on "-" so a bare
id works). Meta links look like
`https://watch.corsflix.net/movies/693134` /
`https://watch.corsflix.net/tv/1399`.

Stream links are opaque: `corsflix:movie:{id}`,
`corsflix:tv:{id}:{season}:{episode}`; series meta uses
episodesLink `corsflix:menu:{id}`.

## Streams

The site's own playback is a picker of iframe embeds
(vidlink, vidsrc.cc/su/to/xyz, videasy, autoembed,
multiembed, filmku, primewire, rivestream.ru, warezcdn,
frembed, insertunit, 2embed, nontongo, moviesapi,
streamsito) — no static m3u8. Playback resolves by TMDB
id, in order:

1. CinePro (farm backend, verified live):
   `GET https://www.chillflix.pw/api/cinepro/sources?type=&tmdbId=[&season=&episode=]`
   signed proxy HLS; cold-title retries.
2. Jennifer (PunkFlix signed HLS) and Zendaya (Yenime
   DASH, skipped for downloads) — shared Cinezo-family
   fallbacks; both 403 from the sandbox IP (known ban),
   CinePro is the verified path.

Settings: `includeSubtitles=true`, `siteBaseUrl=""`,
`apiBaseUrl=""` (`https://watch.corsflix.net/api`),
`playerBaseUrl=""` (cinepro
`https://www.chillflix.pw`), `tmdbBaseUrl=""`,
`tmdbApiKey=""` (bundled-key default).

Tests: custom live harness `test-corsflix-provider.js` —
ALL OK (TMDB shelves with daily filtering, own-API
search/meta/episodes, CinePro Rive HLS for Dune: Part
Two and GoT S1E1). Official `npm test -- corsflix`:
catalog/posts/meta/stream PASS (episodes step skipped on
a randomly-picked movie; custom harness covers episodes).
