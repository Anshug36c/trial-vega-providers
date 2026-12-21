# Nflix Provider

Provider for https://nflixtv.eu/ (list item #111;
nflixtv.cc redirects here). Verified live 2026-12-21.

## Catalog / search / meta / episodes

 The site (brand Nflix) is a custom-JS site whose TMDB metadata
is proxied server-side via `/api/tmdb/{path}` on
nflixtv.eu (`window.SF_CONFIG`: "TMDB metadata is
proxied server-side via /api/tmdb (no client API
key exposed)"). Verified live as a full TMDB
passthrough: `trending/{all|movie|tv}/{day|week}`,
`movie/{popular|top_rated|now_playing}`,
`discover/{movie|tv}` (with_genres/sort_by work),
`search/{multi|movie|tv}?query=`,
`{movie|tv}/{id}` (append_to_response honored),
`tv/{id}/season/{n}`. No client key is sent.

Shelves use the proxy's real sorts (8 shelves +
19 genre shelves; page 1 movies, page 2+ TV,
daily-broadcast genres filtered on TV). Post
links `/movie/{id}`, `/tv/{id}`; stream links
`nflixtv:movie:{id}`, `nflixtv:tv:{id}:{season}:{episode}`,
`nflixtv:menu:{id}`.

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
`apiBaseUrl=""` (`https://nflixtv.eu/api/tmdb`),
`playerBaseUrl=""` (cinepro
`https://www.chillflix.pw`).

Tests: custom live harness `test-nflixtv-provider.js` —
ALL OK. Official `npm test -- nflixtv`: PASSED 5/5.
