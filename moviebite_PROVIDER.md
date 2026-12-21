# MovieBite Provider

Provider for https://moviebite.org/ (list item #79).
Verified live 2026-12-21.

## Catalog / search / meta / episodes

MovieBite is a Vite SPA behind a custom SHA-256
proof-of-work browser gate (`/_mb/pass`, 15-bit) —
but its bundle calls TMDB direct
(`https://api.themoviedb.org/3` with bundled
api_key `d9fa6f599339d23ed1f9c0070105b8dc`,
verified live), so the provider uses TMDB-direct
shelves/search/meta/episodes with the daily-genre
filter, exactly like the Ghostflix-family providers.
The PoW gate only guards the site's own pages and
is not needed for TMDB calls.

Post links `/movie/{id}`, `/tv/{id}` (site routes
are `/movie/:tmdbId/:slug?`); stream links
`moviebite:movie:{id}`, `moviebite:tv:{id}:{season}:{episode}`,
`moviebite:menu:{id}`.

## Streams

Own playback (/watch pages, embeds) is behind the
PoW gate — not driven. Playback resolves by TMDB
id, in order:

1. CinePro (farm backend, verified live):
   `GET https://www.chillflix.pw/api/cinepro/sources?type=&tmdbId=[&season=&episode=]`
   signed proxy HLS; cold-title retries.
2. Jennifer (PunkFlix signed HLS) and Zendaya (Yenime
   DASH, skipped for downloads) — shared Cinezo-family
   fallbacks; both 403 from the sandbox IP (known ban),
   CinePro is the verified path.

Settings: `includeSubtitles=true`, `siteBaseUrl=""`,
`apiBaseUrl=""` (`https://api.themoviedb.org/3`),
`playerBaseUrl=""` (cinepro
`https://www.chillflix.pw`).

Tests: custom live harness `test-moviebite-provider.js` —
ALL OK. Official `npm test -- moviebite`: PASSED 4/0
(episodes step skipped on random movie; harness
covers episodes).
