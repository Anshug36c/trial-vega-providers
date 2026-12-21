# FlikHub Provider

Provider for https://flikhub.net/ (list item #4).

FlikHub is a Next.js TMDB frontend exposing a generic TMDB proxy —
`GET /api/tmdb/{tmdb-path}` on flikhub.net forwards discover /
trending / search / details / season episodes (verified live
2026-12-21). This provider uses that proxy directly (no HTML
scraping) for catalog, search, meta (with `external_ids,credits`
appended; series IMDb id comes from external_ids) and episodes
(TMDB `tv/{id}/season/{n}`; season 0 Specials skipped).

Playback: FlikHub watch pages (`/watch/movie/{id}`,
`/watch/tv/{id}/{season}/{episode}`) embed player.cinezo.live, so
streams resolve TMDB IDs through the same Cinezo backends as
ArrowTV/Cinezo — Jennifer 4K (PunkFlix HLS, browser UA) and Zendaya
(Yenime DASH, empty UA), plus opt-in Anne/Berlin/Sadie.

Catalog/search posts filter out TMDB News (10763) and Talk (10767)
genres: daily broadcasts whose episodes the backends don't carry
(this also keeps the official harness's random picks streamable).

Tests: custom live harness `test-flikhub-provider.js` ALL OK;
official `npm test -- flikhub` PASSED 5/5.
