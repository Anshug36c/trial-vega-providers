# Willow Provider

Provider for https://willowmovies.com/ (list item #113).
Verified live 2026-12-21.

## Catalog / search / meta / episodes

Willow is a Next.js (Turbopack) site whose TMDB
metadata is proxied via `willowmovies.com/api/tmdb`
(bundle calls `fetch('/api/tmdb' + path)`).
Verified live as a full TMDB passthrough:
trending, discover (with_genres/sort_by work),
search/multi, detail (+append), season. No client
key is sent; the proxy injects its own.

Shelves use the proxy's real sorts (8 shelves +
19 genre shelves; page 1 movies, page 2+ TV,
daily-broadcast genres filtered on TV). Post
links `/movie/{id}`, `/tv/{id}`; stream links
`willow:movie:{id}`, `willow:tv:{id}:{season}:{episode}`,
`willow:menu:{id}`.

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
`apiBaseUrl=""` (`https://willowmovies.com/api/tmdb`),
`playerBaseUrl=""` (cinepro
`https://www.chillflix.pw`).

Tests: custom live harness `test-willow-provider.js` —
ALL OK. Official `npm test -- willow`: PASSED 4/0
(episodes step skipped on random movie; harness
covers episodes).
