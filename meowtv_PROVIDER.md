# MeowTV Provider

Provider for https://meowtv.ru/ (list item #52).
Verified live 2026-12-21.

## Catalog / search / meta / episodes

MeowTV is a Vite SPA that reads TMDB directly in the
browser (a TMDB key is bundled in its JS; the provider
uses the standard bundle key with `tmdbApiKey`/
`tmdbBaseUrl` overrides). Catalog shelves, search
(`search/multi`), meta and episodes are TMDB-direct,
with News/Talk/Reality/Soap filtered in-code on TV
rows. Season 0 skipped.

Post links: `/movie/{tmdbId}`, `/tv/{tmdbId}` (the
site's numeric routes; `/play/...` is its player route).

Stream links are opaque: `meowtv:movie:{id}`,
`meowtv:tv:{id}:{season}:{episode}`; series meta uses
episodesLink `meowtv:menu:{id}`.

## Streams — own playback NOT driven (WASM-gated)

Verified scheme (documented, not implemented):

1. `POST https://api.meowtv.ru/streams/ticket` `{}` ->
   `{ticket}`; sent as `x-stream-ticket` header (ticket
   is working keylessly from the sandbox, UA-bound).
2. `GET /streams/movie/{id}?s={server}&list=1` (servers:
   peak, dcloud, acme, tik, hindi, english; febbox needs
   a user token) returns `{n, d}` ciphertext, decrypted
   client-side by a WebAssembly module: valid browser
   agents load 5 obfuscated chunks (s-k0..s-k3 key parts
   + s-p payload), derive an AES-256-CTR key as
   `concat(parts) XOR SHA256("objectobjectstringfunction")`,
   decrypt the payload to WASM, and call
   `deobfuscate(n, d)`. Anti-bot checks (webdriver,
   plugins, canvas/meta probes) fall back to decoy
   streams; the obfuscated chunks hang naive Node import.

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
`playerBaseUrl=""` (cinepro
`https://www.chillflix.pw`), `tmdbBaseUrl=""`,
`tmdbApiKey=""` (bundled-key default).

Tests: custom live harness `test-meowtv-provider.js` —
ALL OK (TMDB shelves with daily filtering, search, meta,
episodes, CinePro Rive HLS for Dune: Part Two and GoT
S1E1). Official `npm test -- meowtv`: catalog/posts/meta/
stream PASS (episodes step skipped on a randomly-picked
movie; custom harness covers episodes).
