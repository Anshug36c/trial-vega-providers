# Cinezo Provider

Provider for https://cinezo.st/ (list item #3) — the Cinezo streaming
frontend whose player (`player.cinezo.live`) ArrowTV embeds.

Same API family as ArrowTV (`/api/discover`, `/api/categories`,
`/api/trending`, `/api/search`, `/api/tv-episodes`, `/api/media-info`),
verified live 2026-12-21, with two differences handled in code:

1. **Cloudflare UA rule:** cinezo.st 403s axios requests carrying only
   the plain browser `User-Agent` + `Accept` set; an empty UA (or full
   browser fetch headers) passes on every endpoint. Site requests in
   this provider send an empty UA. PunkFlix playback still uses the
   browser UA its CDN requires.
2. **Fragmented detail payload:** the RSC `t` object is slim
   (`poster_path`, `vote_average`, `first_air_date`, unused date as
   `"$undefined"`); genres render as SSR `cj-chip` spans, seasons live
   in a sibling `{"tvId":...,"seasons":[...]}` prop, and the synopsis is
   in the meta description. `shared.ts: enrichCinezoDetail` merges
   these into the fields meta/episodes expect.

Streams resolve TMDB IDs through the same Cinezo-player backends as
ArrowTV: Jennifer 4K (PunkFlix HLS, browser UA) and Zendaya (Yenime
DASH, empty UA), plus opt-in Anne/Berlin/Sadie.

Tests: custom live harness `test-cinezo-provider.js` ALL OK; official
`npm test -- cinezo` PASSED 5/5.
