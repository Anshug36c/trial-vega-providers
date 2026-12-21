# Nuuh Provider

Provider for https://nuuh.lat/ (list item #91).
Verified live 2026-12-21.

## Catalog / search / meta / episodes

Nuuh is a Next.js site with an action proxy at
`nuuh.lat/api/tmdb?action=...` (verified live):

- `action=discover&type={movie|tv}&page=` → bare
  TMDB item array (sort/genre params ignored;
  items carry `genre_ids`).
- `action=search&q=&page=` → bare TMDB multi
  array (`media_type` present).
- `action=details&id=&type={movie|tv}` → trimmed
  detail (title/name, overview, poster/backdrop/
  logo paths, `genres[{id,name}]`, `vote_average`,
  `credits{cast}` for TV, `number_of_seasons` for
  TV; no IMDb id exposed — meta fills it via
  TMDB-direct best-effort).
- `action=season&tvId=&season=` → TMDB season
  shape with `episodes[]`.
- `action=home` → named shelves (unused).

Shelves page through discover (Popular/Top Rated/
New offset to differ from Trending since no sort
param exists). Genre/anime shelves scan discover
pages filtering by `genre_ids`; daily-broadcast
genres filtered on TV. Post links `/movie/{id}`,
`/tv/{id}`; stream links `nuuh:movie:{id}`,
`nuuh:tv:{id}:{season}:{episode}`, `nuuh:menu:{id}`.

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
`apiBaseUrl=""` (`https://nuuh.lat/api`),
`playerBaseUrl=""` (cinepro
`https://www.chillflix.pw`).

Tests: custom live harness `test-nuuh-provider.js` —
ALL OK. Official `npm test -- nuuh`: PASSED 4/0
(episodes step skipped on random movie; harness
covers episodes).
