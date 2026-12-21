# Hexa Provider

Provider for https://hexa.su/ (list item #57).
Verified live 2026-12-21.

## Catalog / search / meta / episodes

Hexa is a Vite SPA (same site family as Flixer #54)
backed by its own keyless TMDB proxy:

`GET https://theemoviedb.hexa.su/api/tmdb/{path}`

TMDB-shaped paths (`trending/...`, `discover/...`,
`search/multi`, `movie/{id}`, `tv/{id}`,
`tv/{id}/season/{n}`), no key. Everything (shelves,
search, meta, episodes) uses the proxy, with
News/Talk/Reality/Soap filtered in-code on TV rows.
Season 0 skipped.

Post links: `/details/movie/{id}`, `/details/tv/{id}`
(the site's detail routes; `/watch/...` player routes
also parse).

Stream links are opaque: `hexa:movie:{id}`,
`hexa:tv:{id}:{season}:{episode}`; series meta uses
episodesLink `hexa:menu:{id}`.

## Streams — own playback NOT driven (WASM+HMAC-gated)

Same client-loader scheme as Flixer (#54) — see
`flixer_PROVIDER.md` for the full protocol: modules
`/assets/client/tmdb-image-enhancer.js` +
`tmdb-poster-utils.js` loaded from the proxy root
(`theemoviedb.hexa.su`), wasm-bindgen `img_data`
(get_img_key/process_img_data), HMAC secure headers
with server-time sync, encrypted `.../images`
endpoint returning NATO-server poster_sources. WASM is
unavailable in the app runtime, so playback resolves
by TMDB id instead, in order:

1. CinePro (farm backend, verified live):
   `GET https://www.chillflix.pw/api/cinepro/sources?type=&tmdbId=[&season=&episode=]`
   signed proxy HLS; cold-title retries.
2. Jennifer (PunkFlix signed HLS) and Zendaya (Yenime
   DASH, skipped for downloads) — shared Cinezo-family
   fallbacks; both 403 from the sandbox IP (known ban),
   CinePro is the verified path.

Settings: `includeSubtitles=true`, `siteBaseUrl=""`,
`apiBaseUrl=""` (`https://theemoviedb.hexa.su/api/tmdb`),
`playerBaseUrl=""` (cinepro
`https://www.chillflix.pw`).

Tests: custom live harness `test-hexa-provider.js` —
ALL OK. Official `npm test -- hexa`: PASSED 5/5.
