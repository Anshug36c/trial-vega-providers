# Zoryva Provider

Provider for https://zoryva.me/ (list item #132).
Verified live 2026-12-21.

## Catalog / search / meta / episodes

Zoryva is a Next.js app with its own API at
`zoryva.me/api` (verified live):

- `GET /browse?type=movie|tv|anime&page=&genre=<name>`
  (genre is a NAME, case-insensitive) → `{items, hasMore}`
- `GET /home` → `{rows:[{key,title,type,items}]}` —
  page-1 shelves (`popular-movies`, `popular-tv`,
  `top-rated`, `new-releases`, `trending-anime`, ...)
- `GET /search?q=&page=` → `{items}`
- `GET /detail?type=&id=` — rich normalized detail
  (genres as names, cast, voteAverage, imdbId;
  TV `seasons[]` embed `episodes[]`)

Items are normalized: `{id:"tmdb-{n}", externalId,
mediaType, title, posterPath(full), genres[]}`.
Daily-broadcast genres filtered client-side by
name on TV/anime. Post links `/movie/{id}`,
`/tv/{id}`; stream links `zoryva:movie:{id}`,
`zoryva:tv:{id}:{season}:{episode}`,
`zoryva:menu:{id}`.

## Streams

Own playback not driven. Playback resolves by
TMDB id, in order:

1. CinePro (farm backend, verified live):
   `GET https://www.chillflix.pw/api/cinepro/sources?type=&tmdbId=[&season=&episode=]`
   signed proxy HLS; cold-title retries.
2. Jennifer (PunkFlix signed HLS) and Zendaya
   (Yenime DASH, skipped for downloads) — shared
   Cinezo-family fallbacks; both 403 from the
   sandbox IP (known ban), CinePro is the
   verified path.

Settings: `includeSubtitles=true`, `siteBaseUrl=""`,
`apiBaseUrl=""` (`https://zoryva.me/api`),
`playerBaseUrl=""` (cinepro
`https://www.chillflix.pw`).

Tests: custom live harness `test-zoryva-provider.js`
— ALL OK. Official `npm test -- zoryva`: PASSED
(episodes step skipped on random movie; harness
covers episodes).
