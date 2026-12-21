# SvStream Provider

Provider for https://svstream.cc/ (list item #85;
mirror nomorflix.cc item #86 shares the backend).
Verified live 2026-12-21.

## Catalog / search / meta / episodes

SvStream is a React SPA (heavily obfuscated
bundles, same template as NomorFlix) whose content
API returns **AES-256-GCM encrypted JSON**:
base64 body, IV = first 12 bytes, tag = last 16
bytes, signaled by response header `x-enc: 1`
(optional `x-enc-z: 1` = gzipped plaintext,
`x-enc-kv` = key version). The bundle ships the
keys (extracted by deobfuscating api.js string
tables — see `/home/user/tools/deob.py`):

- default key `a888f761…fda2c1a8` (decrypts all
  probed endpoints on both domains)
- keyring `k261215fjh` → `547747d0…cba0780`,
  `k2612085m8` → `c530bc42…fe299`

`shared.ts` implements pure-JS AES-256 (CTR mode;
tag check replaced by JSON validation across key
candidates) + base64/UTF-8 decoding, and honors
`x-enc-z` via DecompressionStream when present
(server did not send it in probes).

Endpoints (all encrypted, verified live):

- `GET /library/browse/{movies|tvshows}?page=&sort={popular|rating}&genres=`
  → `{page,count,results:[{tmdb_id,title,poster,backdrop,year,rating,genres:[short names]}]}`.
  `sort=top_rated|newest` ignored (falls back to
  popular); `genres=` filters server-side for
  movies but is ignored for tvshows — genre
  shelves scan pages filtering by genre name.
- `GET /library/latest/movies` → `{results:[{tmdb_id,...}]}` (New Movies shelf).
- `GET /metadata/search?q=&type=all&sort=popular[&page=]`
  → `{query,count,results:[{media_type,tmdb_id,title,poster,...}]}` (anime/person rows skipped).
- `GET /metadata/{movie|tv}/{id}` → rich detail:
  `ids{tmdb,imdb}`, absolute poster/backdrop,
  genre names, `cast[{name,character}]`,
  `rating{average,count}`, TV `seasons[]`.
- `GET /metadata/tv/{id}/season/{n}` →
  `{episodes:[TMDB-standard episode objects]}`.

Daily-broadcast genres (News/Talk/Reality/Soap by
name) filtered on TV rows. Anime shelf scans
tvshows for Animation. Post links `/movie/{id}`,
`/tv/{id}`; stream links `svstream:movie:{id}`,
`svstream:tv:{id}:{season}:{episode}`,
`svstream:menu:{id}`.

## Streams

Own playback resolves embed pages
(streamstart.cfd / startingstream.cfd /
magicthe.com) — no static m3u8 driven (embed
session is account/captcha-gated). Playback
resolves by TMDB id, in order:

1. CinePro (farm backend, verified live):
   `GET https://www.chillflix.pw/api/cinepro/sources?type=&tmdbId=[&season=&episode=]`
   signed proxy HLS; cold-title retries.
2. Jennifer (PunkFlix signed HLS) and Zendaya (Yenime
   DASH, skipped for downloads) — shared Cinezo-family
   fallbacks; both 403 from the sandbox IP (known ban),
   CinePro is the verified path.

Settings: `includeSubtitles=true`, `siteBaseUrl=""`,
`apiBaseUrl=""` (`https://svstream.cc`),
`playerBaseUrl=""` (cinepro
`https://www.chillflix.pw`).

Tests: custom live harness `test-svstream-provider.js` —
ALL OK. Official `npm test -- svstream`: PASSED 5/5.
