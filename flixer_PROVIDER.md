# Flixer Provider

Provider for https://flixer.gd/ (list item #54; flixer.su
#55 redirects here). Verified live 2026-12-21.

## Catalog / search / meta / episodes

Flixer is a Vite SPA backed by its own keyless TMDB
proxy (the subdomain literally reads
`plsdontscrapemelove`):

`GET https://plsdontscrapemelove.flixer.gd/api/tmdb/{path}`

TMDB-shaped paths (`trending/movie/day`, `discover/tv`,
`search/multi`, `movie/{id}`, `tv/{id}`,
`tv/{id}/season/{n}`), no key. Everything (shelves,
search, meta, episodes) uses the proxy, with
News/Talk/Reality/Soap filtered in-code on TV rows.
Season 0 skipped. `append_to_response=external_ids,credits`
works through the proxy.

Post links: `/watch/movie/{id}`, `/watch/tv/{id}/1/1`.

Stream links are opaque: `flixer:movie:{id}`,
`flixer:tv:{id}:{season}:{episode}`; series meta uses
episodesLink `flixer:menu:{id}`.

## Streams — own playback NOT driven (WASM+HMAC-gated)

Verified scheme (documented, not implemented):

1. Client modules are loaded from the proxy root:
   `/assets/client/tmdb-image-enhancer.js` +
   `tmdb-poster-utils.js`. The enhancer loads a
   wasm-bindgen module (`/assets/wasm/img_data.js` +
   `img_data_bg.wasm`, `WASM_BASE_URL` = proxy root);
   `get_img_key()` returns a 64-char key and
   `process_img_data(ciphertext, key)` decrypts server
   payloads to JSON.
2. Server time: `GET {proxy}/api/time?t=` -> `{timestamp}`.
3. Secure headers per request:
   `X-Api-Key: {key}`,
   `X-Request-Timestamp: {serverSeconds}`,
   `X-Request-Nonce: {22-char b64url of 16 random bytes}`,
   `X-Request-Signature: base64(HMAC-SHA256(key={key as
   utf8}, msg="{key}:{ts}:{nonce}:{pathname}"))`,
   `X-Client-Fingerprint: {canvas/screen/UA hash}`.
   (Bundled fetch interceptors also hardcode
   `x-fingerprint-lite` constants for the images paths.)
4. `GET {proxy}/api/tmdb/movie/{id}/images` (or
   `.../tv/{id}/season/{s}/episode/{e}/images`) with
   `bW90aGFmYWth: 1` + `Accept: text/plain` returns an
   encrypted server list -> `{sources:[{server,url}],
   servers:{...}}` (NATO-alphabet server names).
5. Per server: same URL with `X-Only-Sources: 1` +
   `X-Server: {nato}` -> decrypt -> `sources[]` entry
   `url` (m3u8) for that server. Client tries servers in
   NATO order, max ~50 process calls per session.

WASM is unavailable in the app runtime, so playback
resolves by TMDB id instead, in order:

1. CinePro (farm backend, verified live):
   `GET https://www.chillflix.pw/api/cinepro/sources?type=&tmdbId=[&season=&episode=]`
   signed proxy HLS; cold-title retries.
2. Jennifer (PunkFlix signed HLS) and Zendaya (Yenime
   DASH, skipped for downloads) — shared Cinezo-family
   fallbacks; both 403 from the sandbox IP (known ban),
   CinePro is the verified path.

Settings: `includeSubtitles=true`, `siteBaseUrl=""`,
`apiBaseUrl=""`
(`https://plsdontscrapemelove.flixer.gd/api/tmdb`),
`playerBaseUrl=""` (cinepro
`https://www.chillflix.pw`).

Tests: custom live harness `test-flixer-provider.js` —
ALL OK (proxy shelves with daily filtering, search,
meta, episodes, CinePro Rive HLS for Dune: Part Two and
GoT S1E1). Official `npm test -- flixer`: PASSED 5/5.
