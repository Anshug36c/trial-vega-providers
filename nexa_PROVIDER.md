# Nexa Provider

Provider for https://nexa.mov/ (list item #58).
Verified live 2026-12-21.

## Catalog / search / meta / episodes

Nexa is a SvelteKit site backed by its own API
(`backend.nexa.mov`, with a fallback origin):

- `GET /v1/home?anilistShare=0` -> `{ hero, top10, rails }`
- `GET /v1/rail?id={railId}&page={n}` -> `{ items, nextPage }`
  (rails without a "more" page 404 here; page 1 then
  comes from `/v1/home` rails)
- `GET /v1/browse?type=movie|tv`, `GET /v1/anime`
  (AniList catalogue), `GET /v1/titles/similar?ref=tmdb:movie:{id}`,
  `GET /v1/mapping/anilist-tmdb` (full AniList->TMDB map)

Rail shelves (Trending This Week, In Theaters Now,
Acclaimed Films/Series, Currently Airing, IMDb Most
Popular Movies, RT Certified Fresh Movies) come from
the backend rails; items carry TMDB refs + full poster
urls (AniList items filtered out). Anime + genre
shelves, search (no backend search endpoint exists —
`/v1/search` 404s; TMDB `search/multi` used), meta and
episodes are TMDB-direct, with News/Talk/Reality/Soap
filtered in-code on TV rows. Season 0 skipped.

Post links: `/watch/tmdb-movie/{id}`,
`/watch/tmdb-tv/{id}`. `/watch/anilist/{id}` links also
parse (meta resolves AniList id -> title -> TMDB match,
as in Sleepy).

Stream links are opaque: `nexa:movie:{id}`,
`nexa:tv:{id}:{season}:{episode}`; series meta uses
episodesLink `nexa:menu:{id}`.

## Streams — own playback NOT driven (remote WASM runtime)

Verified scheme (documented, not implemented): the
player loads a remote sources module
(`GET /v1/runtime.json` -> `{moduleUrl, wasmUrl, abi:3,
configVersion}`; module at `/v1/runtime/sources.mjs`
plus a WASM binary). Session: optional puzzle/viewer
proof -> `handshake()` bytes POSTed as octet-stream to
`/v1/session` -> encrypted session accepted via
`accept()`. Playback: `POST /v1/playlist` with sealed
envelopes per server codename; responses opened with
the session-wrapped module (`open`), version/session
retry handling. WASM + custom crypto handshake are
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
`apiBaseUrl=""` (`https://backend.nexa.mov/v1`),
`playerBaseUrl=""` (cinepro
`https://www.chillflix.pw`), `tmdbBaseUrl=""`,
`tmdbApiKey=""` (bundled-key default).

Tests: custom live harness `test-nexa-provider.js` —
ALL OK (backend rails incl. home-fallback rail, TMDB
anime/genres/search/meta/episodes, CinePro Rive HLS for
Dune: Part Two and GoT S1E1). Official `npm test --
nexa`: catalog/posts/meta/stream PASS (episodes step
skipped on a randomly-picked movie; custom harness
covers episodes).
