# Flickystream Provider

Provider for https://flickystream.mov/ (list item #53).
Verified live 2026-12-21. Same site template as MeowTV
(#52) with its own backend host.

## Catalog / search / meta / episodes

Vite SPA reading TMDB directly in the browser (same
bundled TMDB key family as #52; provider uses the
standard bundle key with `tmdbApiKey`/`tmdbBaseUrl`
overrides). Catalog shelves, search (`search/multi`),
meta and episodes are TMDB-direct, with
News/Talk/Reality/Soap filtered in-code on TV rows.
Season 0 skipped.

Post links: `/movie/{tmdbId}`, `/tv/{tmdbId}`.

Stream links are opaque: `flickystream:movie:{id}`,
`flickystream:tv:{id}:{season}:{episode}`; series meta
uses episodesLink `flickystream:menu:{id}`.

## Streams — own playback NOT driven (WASM-gated)

Same scheme as MeowTV (#52), own host
`api.flickystream.mov`: `POST /streams/ticket` ->
`x-stream-ticket` header; `/streams/{movie|tv}/...`
returns `{n, d}` ciphertext decrypted by a client-side
WebAssembly deobfuscate module (AES-256-CTR, key from
obfuscated chunks XOR browser-fingerprint SHA-256,
anti-bot decoy fallbacks). WASM is unavailable in the
app runtime — see `meowtv_PROVIDER.md` for the full
protocol write-up. Playback resolves by TMDB id:

1. CinePro (farm backend, verified live):
   `GET https://www.chillflix.pw/api/cinepro/sources?type=&tmdbId=[&season=&episode=]`
   signed proxy HLS; cold-title retries.
2. Jennifer (PunkFlix signed HLS) and Zendaya (Yenime
   DASH, skipped for downloads) — shared Cinezo-family
   fallbacks; both 403 from the sandbox IP (known ban),
   CinePro is the verified path.

Settings: `includeSubtitles=true`, `siteBaseUrl=""`,
`playerBaseUrl=""` (cinepro
`https://www.chillflix.pw`), `tmdbBaseUrl=""`,
`tmdbApiKey=""` (bundled-key default).

Tests: custom live harness `test-flickystream-provider.js`
— ALL OK. Official `npm test -- flickystream`:
PASSED 5/5.
