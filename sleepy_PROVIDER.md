# Sleepy Provider

Provider for https://sleepy.lat/ (list item #51).
Verified live 2026-12-21.

## Catalog / search / meta / episodes

Sleepy is a client-side SPA that reads TMDB directly in
the browser (its bundled config carries its own TMDB
key; CORS/m3u8 proxies on doze/nap.sleepy.lat). The
provider mirrors that: catalog shelves, search, meta and
episodes all use TMDB directly (bundled public key,
`tmdbApiKey`/`tmdbBaseUrl` overrides), with
News/Talk/Reality/Soap filtered in-code on TV rows.
Season 0 skipped.

Routes: `/m/{slug}-{tmdbId}` (movies), `/s/{slug}-{tmdbId}`
(TV), `/a/{slug}-{anilistId}` (anime). The Anime shelf
emits `/s/` TMDB links; pasted `/a/` links are resolved
in meta via AniList GraphQL (id -> title, no key) then a
TMDB ja/animation search match (verified: One Piece
AniList 21 -> TMDB 37854).

Stream links are opaque: `sleepy:movie:{id}`,
`sleepy:tv:{id}:{season}:{episode}`; series meta uses
episodesLink `sleepy:menu:{id}`.

## Streams

Own playback sources come from the dream backend
(`https://dream.sleepy.lat/meta` serves an SRI-pinned
engine JS file, Turnstile-gated) — not driven. Playback
resolves by TMDB id, in order:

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

Tests: custom live harness `test-sleepy-provider.js` —
ALL OK (TMDB shelves with daily filtering, search, meta,
episodes, CinePro Rive HLS for Dune: Part Two and GoT
S1E1; `/a/` AniList resolution spot-checked). Official
`npm test -- sleepy`: PASSED 5/5.
