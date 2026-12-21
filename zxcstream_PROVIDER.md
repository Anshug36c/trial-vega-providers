# ZXCStream Provider

Provider for https://zxcstream.com/ (list item #99).
Verified live 2026-12-21.

## Catalog / search / meta / episodes

ZXCStream is a Next.js (Turbopack) site with a
TMDB-shaped proxy under `/database/` (verified live):

- `GET /database/trending/{all|movie|tv}/{day|week}?page=`
- `GET /database/discover/{movie|tv}?page=&sort_by=...`
  (sort_by honored; with_genres ignored — genre and
  anime shelves scan popularity-sorted pages
  filtering by `genre_ids`, daily-filtered on TV)
- `GET /database/search/{multi|movie|tv}?query=&page=`
- `GET /database/details/{type}/{id}?image=1&recommendation=1&cast=1&language=en`
  (full TMDB detail incl. credits; movie imdb_id
  present, TV imdb omitted — filled best-effort via
  TMDB-direct in meta)
- `GET /database/season/{tvId}/{n}`

No TMDB list endpoints (`movie/popular` etc.) —
Popular/Top Rated/New shelves use discover with
`sort_by` (popularity / vote_average+vote_count.gte /
release_date offsets). Post links `/movie/{id}`,
`/tv/{id}`; stream links `zxcstream:movie:{id}`,
`zxcstream:tv:{id}:{season}:{episode}`,
`zxcstream:menu:{id}`.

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
`apiBaseUrl=""` (`https://zxcstream.com/database`),
`playerBaseUrl=""` (cinepro
`https://www.chillflix.pw`).

Tests: custom live harness `test-zxcstream-provider.js` —
ALL OK. Official `npm test -- zxcstream`: PASSED 5/5.
