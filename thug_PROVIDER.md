# ThugTV Provider

Provider for https://thugtv.cc/ (list item #74).
Verified live 2026-12-21.

## Catalog / search / meta / episodes

ThugTV is a Next.js site (mirrors thugtv.st /
thugtv.online; API fallbacks api.thugtv.online,
thugtv.st/api). Its client bundle calls TMDB
directly with a bundled read-access JWT
(`Authorization: Bearer ...`, aud
9164316bc0fdeaaada7b7a7fbf7a7264). The provider uses
TMDB-direct shelves/search/meta/episodes with the
daily-genre filter (News/Talk/Reality/Soap on TV),
exactly like the Ghostflix-family providers:

- trending/discover/search/multi/detail/season
  paths on `https://api.themoviedb.org/3`
- Season 0 skipped.

Post links obfuscate TMDB ids:
`/{movie|tv}/v_{tag}_{hex}` (salt
`thuk_vault_salt_2026_x`; FNV-1a tag +
salt-XOR keystream hex — ported from bundle
module 39651 and round-trip verified). Meta parses
both obfuscated and plain numeric links.

Stream links are opaque: `thug:movie:{id}`,
`thug:tv:{id}:{season}:{episode}`; series meta uses
episodesLink `thug:menu:{id}`.

## Streams

Own playback resolves server-side via
`/api/stream/source/{token}` (media2.thugtv.st /
media.{domain}, knight.thugtvrelay.icu relay on
st/cc) to embed pages — no static m3u8 driven, and
the source token scheme is not reproduced. Playback
resolves by TMDB id, in order:

1. CinePro (farm backend, verified live):
   `GET https://www.chillflix.pw/api/cinepro/sources?type=&tmdbId=[&season=&episode=]`
   signed proxy HLS; cold-title retries.
2. Jennifer (PunkFlix signed HLS) and Zendaya (Yenime
   DASH, skipped for downloads) — shared Cinezo-family
   fallbacks; both 403 from the sandbox IP (known ban),
   CinePro is the verified path.

Settings: `includeSubtitles=true`, `siteBaseUrl=""`,
`apiBaseUrl=""` (`https://api.themoviedb.org/3`),
`playerBaseUrl=""` (cinepro
`https://www.chillflix.pw`).

Tests: custom live harness `test-thug-provider.js` —
ALL OK. Official `npm test -- thug`: PASSED 4/0
(episodes step skipped on random movie; harness
covers episodes).
