# CineBros Provider

Provider for https://cinebros.net/ (list item #117).
Verified live 2026-12-21.

## Catalog / search / meta / episodes

CineBros is a custom-JS site; its bundle rewrites
`api.themoviedb.org/3/...` calls (api_key stripped)
to its caching Cloudflare Worker gateway
`epfopf2vba.chandlerjaramillojxcs.workers.dev/3/...`
(with same-origin `/m/3/...` as fallback in-app).
Verified live as a full TMDB passthrough at the
Worker: trending, discover (with_genres/sort_by
work), search/multi, detail (+append), season.
No client key is sent.

Shelves use the proxy's real sorts (8 shelves +
19 genre shelves; page 1 movies, page 2+ TV,
daily-broadcast genres filtered on TV). Post
links `/movie/{id}`, `/tv/{id}`; stream links
`cinebros:movie:{id}`,
`cinebros:tv:{id}:{season}:{episode}`,
`cinebros:menu:{id}`.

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
`apiBaseUrl=""`
(`https://epfopf2vba.chandlerjaramillojxcs.workers.dev/3`;
same-origin fallback `https://cinebros.net/m/3`),
`playerBaseUrl=""` (cinepro
`https://www.chillflix.pw`).

Tests: custom live harness `test-cinebros-provider.js` —
ALL OK. Official `npm test -- cinebros`: PASSED 5/5.
