# DioStream Provider

Provider for https://diostream.cc/ (list item #87).
Verified live 2026-12-21. Same backend/template
as SvStream (#85) / NomorFlix (#86).

## Catalog / search / meta / episodes

AES-256-GCM encrypted JSON API (`x-enc: 1`
header; bundle keys incl. default
`a888f761…fda2c1a8` verified decrypting live
payloads on this domain). Pure-JS AES-GCM decrypt
in `shared.ts` — see `svstream_PROVIDER.md` for
the full protocol.

Endpoints: `/library/browse/{movies|tvshows}`,
`/library/latest/movies`, `/metadata/search`,
`/metadata/{movie|tv}/{id}`,
`/metadata/tv/{id}/season/{n}`. Daily-broadcast
genres filtered on TV; genre shelves scan browse
pages by short genre names; anime scans tvshows
for Animation. Post links `/movie/{id}`, `/tv/{id}`;
stream links `diostream:movie:{id}`,
`diostream:tv:{id}:{season}:{episode}`,
`diostream:menu:{id}`.

## Streams

Own playback embeds gated — not driven. Playback
resolves by TMDB id, in order:

1. CinePro (farm backend, verified live):
   `GET https://www.chillflix.pw/api/cinepro/sources?type=&tmdbId=[&season=&episode=]`
   signed proxy HLS; cold-title retries.
2. Jennifer (PunkFlix signed HLS) and Zendaya (Yenime
   DASH, skipped for downloads) — shared Cinezo-family
   fallbacks; both 403 from the sandbox IP (known ban),
   CinePro is the verified path.

Settings: `includeSubtitles=true`, `siteBaseUrl=""`,
`apiBaseUrl=""` (`https://diostream.cc`),
`playerBaseUrl=""` (cinepro
`https://www.chillflix.pw`).

Tests: custom live harness `test-diostream-provider.js` —
ALL OK. Official `npm test -- diostream`: PASSED 5/5.
