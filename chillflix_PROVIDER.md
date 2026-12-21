# Chillflix Provider

Provider for https://www.chillflix.lol/ (list item #32).

## Catalog / search (site API); meta / episodes (TMDB direct)

Chillflix is a server-rendered vanilla-JS site ("Movy"
frontend) using TMDB ids everywhere (`/movie/{id}`,
`/tv/{id}`), verified live 2026-12-21:

- `GET /api/browse?type={movie|tv}&genre={id}&sort={...}&page=N`
  -> `{ results: [{ id, title, type, poster, backdrop,
  overview, rating, year, genre_ids, ... }], page,
  total_pages }`. Sorts: `popularity.desc`,
  `vote_average.desc`, `date.desc`, `date.asc`,
  `date_found`. Posters are wsrv.nl proxy urls wrapping
  image.tmdb.org urls (unwrapped for post images).
- `GET /api/search?q=` -> `{ results: [...] }`
- Meta/episodes come from TMDB directly (official API with
  the bundled public key; `tmdbApiKey`/`tmdbBaseUrl`
  overrides), as the site's own preview endpoint
  (`/api/preview/{type}/{id}`) lacks genres/cast/seasons.
  Season 0 (specials) episodes are skipped; TV rows are
  filtered in-code for News/Talk/Reality/Soap genres.

Rows: Trending/Popular/Top Rated/New Movies,
Trending/Popular/Top Rated TV Shows, Anime
(`type=tv&genre=16`), plus 19 genre shelves (page 1 =
movies, page 2+ = TV).

## Streams (site's cinepro backend — driven directly)

The site's player backend resolves streams server-side
(verified live 2026-12-21):

- `GET https://www.chillflix.pw/api/cinepro/sources?type={movie|tv}&tmdbId={id}[&season=&episode=]`
  -> `{ sources: [{ url, type: "hls", quality: "2160p"|...|
  "Auto", provider: { id, name }, audioTracks: [{ id,
  language, label }] }], subtitles: [...], total, ... }`

Source urls are the site's signed proxy
(`www.chillflix.pw/api/cinepro/proxy?px=..&pt=..`, JWT
~3h expiry) and serve playlists with a plain browser UA —
no special playback headers needed. Cold titles scrape
asynchronously server-side (7-13s); when a call returns no
sources the provider retries twice with a 2.5s pause. Up
to 6 deduped sources (by server+quality+type) are returned
with quality tags and audio-language tags; subtitles are
mapped when present.

Stream links are opaque: `chillflix:movie:{id}`,
`chillflix:tv:{id}:{season}:{episode}`; series meta uses
episodesLink `chillflix:menu:{id}`.

Settings: `includeSubtitles=true`, `siteBaseUrl=""`
(post/web links), `apiBaseUrl=""`
(`https://www.chillflix.lol/api`), `playerBaseUrl=""`
(`https://www.chillflix.pw`), `tmdbBaseUrl=""`,
`tmdbApiKey=""` (bundled-key default).

Tests: custom live harness `test-chillflix-provider.js` —
ALL OK, including live cinepro stream resolution (Rive
1080p/720p/480p HLS for Dune: Part Two and GoT S1E1).
Official `npm test -- chillflix`: catalog/posts/meta/
stream PASS (episodes step skipped on a randomly-picked
movie; custom harness covers episodes). Proxy playlist
playback verified directly (200 application/vnd.apple.mpegurl
with audio rendition).
