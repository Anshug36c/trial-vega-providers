# Vuflix Provider

Provider for https://vuflix.co/ (list item #34). Same farm
as Chillflix (#32); verified live 2026-12-21.

## Catalog / search

Catalog rows are the site's SSR browse pages, parsed for
`movie-item media-card` cards (`data-id` = TMDB id, slug
hrefs `/movie/{slug}/{id}` / `/tv/{slug}/{id}`, aria-label
titles, `data-src` posters; 20/page):

- Trending Movies: `/movies` (default), Popular Movies:
  `/movies?sort_by=popularity.desc`, Top Rated Movies:
  `/top-imdb`, New Movies:
  `/movies?sort_by=primary_release_date.desc`
- Trending TV Shows: `/tv-series` (default), Popular TV
  Shows: `/tv-series?sort_by=popularity.desc`, Top Rated
  TV Shows: `/top-imdb?type=tv`, Anime: `/anime`
- 19 genre shelves: `/movies?with_genres[]={movieGenreId}`
  (page 1) and `/tv-series?with_genres[]={tvGenreId}`
  (page 2+), `sort_by=popularity.desc`; pagination `?page=N`

Search uses the site API `GET /api/search?q=&type=all&page=`
(same shape as its dock-search UI).

Meta/episodes come from TMDB directly (public bundle key;
`tmdbApiKey`/`tmdbBaseUrl` overrides), as with Chillflix.
Season 0 (specials) episodes are skipped. Note bare
`/movie/{tmdbId}` routes are 404 on Vuflix — post links
carry the site's slug segment.

## Streams

Primary (site's own player, mirroring `player.js`):
`GET /api/player/session` seeds the `vf_ps` cookie, then
`GET /api/player/sources?type=&tmdbId=&provider=vidfast[&season=&episode=]`
(vidfast is the site's only autoLoad provider). Source
objects are mapped defensively (`qualities[]` expanded,
`candidates[]`/`url` direct entries, iframe embed urls
skipped per the player's own `isIframeSource` rules).

Caveat: from the sandbox IP the primary endpoint returns
an empty stub (`{ok:true,sources:[],player:"toflix-embed"}`)
for every provider/title in ~0.2s — the site's ProxyGuard
appears to gate scrapes by client fingerprint/IP. The code
follows the player protocol exactly, so on residential
clients the own scrape is expected to answer; it is
unverified from the sandbox.

Fallback: the farm's cinepro backend (verified live):
`GET https://www.chillflix.pw/api/cinepro/sources?type=&tmdbId=[&season=&episode=]`
returns signed proxy HLS urls (Rive etc.) with quality and
audio-language tags; cold titles are retried twice with a
2.5s pause. Up to 6 deduped sources; subtitles mapped when
present.

Stream links are opaque: `vuflix:movie:{id}`,
`vuflix:tv:{id}:{season}:{episode}`; series meta uses
episodesLink `vuflix:menu:{id}`.

Settings: `includeSubtitles=true`, `siteBaseUrl=""`,
`apiBaseUrl=""` (`https://vuflix.co/api`),
`playerBaseUrl=""` (cinepro fallback
`https://www.chillflix.pw`), `tmdbBaseUrl=""`,
`tmdbApiKey=""` (bundled-key default).

Tests: custom live harness `test-vuflix-provider.js` —
ALL OK (catalog SSR rows, search, meta, episodes, and
streams via the cinepro fallback: Rive 1080p/720p/480p HLS
for Dune: Part Two and GoT S1E1). Official
`npm test -- vuflix`: catalog/posts/meta/episodes/stream
all PASS (5/5).
