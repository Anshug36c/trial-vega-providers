# Watched Provider

Provider for https://watched.cx/ (list item #65).
Verified live 2026-12-21.

## Catalog / search

Watched is a Next.js site (static assets on
m.brightside.rest). Catalog/search data comes from
page **server actions** (POST with `Next-Action`,
`Content-Type: text/plain`, JSON args; response is
RSC flight text, result on the `1:` line):

- `discoverMoviesAction` `60ed17866023c2b9d956f8041171a877b11960cceb`
  POST /movies `[{genreId,sortBy,year,watchProviderId,companyId}, page]`
- `discoverShowsAction` `60079de5bbedde218dcc3aed6fcd8cd1506a9b1072`
  POST /shows `[{genreId,sortBy,year,networkId,companyId}, page]`
- `searchMoviesAction` / `searchShowsAction`
  `[query, page]`

Both discover actions return TMDB-shaped
`{page, results, total_pages, total_results}`.
Sorts: `popularity.desc`, `vote_average.desc`,
`primary_release_date.desc` (+ `first_air_date.desc`
assumed for shows). TV News/Talk/Reality/Soap
filtered in-code via genre_ids (multi-page fill).

Trending shelves parse the home SSR flight payload
(ProviderRow `topMoviesWeek` / `topShowsWeek`
items). Anime shelf = discoverShows genre 16 +
`original_language=ja` filter.

Action ids rotate on redeploy — if calls fail,
re-extract from the /movies and /shows page chunks
on m.brightside.rest.

## Meta / episodes

Detail pages /browse/{movie|tv}/{id} embed a rich
`item` object in the RSC flight payload (title,
overview, poster/backdrop TMDB paths, rating,
releaseDate, genre names, cast[{name,role}],
seasons). The item carries **no IMDb id** (meta
imdbId is ""). Episodes: the base page embeds only
Season 1 episodes; per-season pages
`/browse/tv/{id}?s={n}` embed that season's episodes.
Season 0 skipped.

Post links: `/browse/movie/{tmdbId}`, `/browse/tv/{tmdbId}`.

Stream links are opaque: `watched:movie:{id}`,
`watched:tv:{id}:{season}:{episode}`; series meta
uses episodesLink `watched:menu:{id}`.

## Streams

Own playback fetches are Turnstile-gated
(POST /api/vod/clearance after a clearance
challenge) — NOT driven. Playback resolves by TMDB
id, in order:

1. CinePro (farm backend, verified live):
   `GET https://www.chillflix.pw/api/cinepro/sources?type=&tmdbId=[&season=&episode=]`
   signed proxy HLS; cold-title retries.
2. Jennifer (PunkFlix signed HLS) and Zendaya (Yenime
   DASH, skipped for downloads) — shared Cinezo-family
   fallbacks; both 403 from the sandbox IP (known ban),
   CinePro is the verified path.

Settings: `includeSubtitles=true`, `siteBaseUrl=""`,
`apiBaseUrl=""` (`https://watched.cx`),
`playerBaseUrl=""` (cinepro
`https://www.chillflix.pw`).

Tests: custom live harness `test-watched-provider.js` —
ALL OK (imdbId/still assertions relaxed: the site
payload has no IMDb id and serves Amazon stills).
Official `npm test -- watched`: PASSED 5/5.
