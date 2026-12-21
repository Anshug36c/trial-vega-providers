# SnugTV Provider

Provider for https://snugtv.one/ (list item #71).
Verified live 2026-12-21.

## Catalog / search

SnugTV is a Next.js site with its own keyless API:

- Discover: `GET /api/discover?kind={movie|tv}&genre={tmdbId}&sort=&page=`
  (sorts: `popularity.desc`, `vote_average.desc`,
  `primary_release_date.desc`; no sort = default feed)
  -> `{results:[{id,type,title,year,rating,poster,backdrop}], more}`
- Search: `GET /api/search?q=` -> `{results:[...]}`
  (single unpaged list; page >1 returns [])

There is no trending sort; Trending shelves use the
API default feed. Anime shelf = TV genre 16 (lite
items carry no language field). Lite items have no
genre_ids, so no daily-genre filtering is possible.

Post links: `/movie/{tmdbId}`, `/tv/{tmdbId}`.

Stream links are opaque: `snug:movie:{id}`,
`snug:tv:{id}:{season}:{episode}`; series meta uses
episodesLink `snug:menu:{id}`.

## Meta / episodes

Assembled from two site sources:

- JSON-LD (schema.org Movie/TVSeries) embedded in the
  detail page HTML: name, image, datePublished,
  genre[], inLanguage, aggregateRating.ratingValue,
  actor[].name (description there is truncated).
- `GET /api/title/{type}/{id}` ->
  `{overview (full), backdrop, logo, date, status}`.

No IMDb id is exposed (meta imdbId ""). isAnime =
genre Animation + inLanguage Japanese.

Episodes from SSR flight payloads: the /tv/{id} page
embeds a season switcher (`"href":"/tv/{id}/season/{n}"`)
and the Season 1 shelf; /tv/{id}/season/{n} pages
embed that season's shelf (cards with href
/watch/tv/{id}/{s}/{e}, aria-label title, still,
synopsis). Season 0 is not linked and is skipped.

## Streams

Own playback lives behind /watch pages with iframe
embeds; no static m3u8 driven. Playback resolves by
TMDB id, in order:

1. CinePro (farm backend, verified live):
   `GET https://www.chillflix.pw/api/cinepro/sources?type=&tmdbId=[&season=&episode=]`
   signed proxy HLS; cold-title retries.
2. Jennifer (PunkFlix signed HLS) and Zendaya (Yenime
   DASH, skipped for downloads) — shared Cinezo-family
   fallbacks; both 403 from the sandbox IP (known ban),
   CinePro is the verified path.

Settings: `includeSubtitles=true`, `siteBaseUrl=""`,
`apiBaseUrl=""` (`https://snugtv.one/api`),
`playerBaseUrl=""` (cinepro
`https://www.chillflix.pw`).

Tests: custom live harness `test-snug-provider.js` —
ALL OK (imdbId assertions relaxed: site exposes
none). Official `npm test -- snug`: PASSED 5/5.
