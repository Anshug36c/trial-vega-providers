# Racz Provider

Provider for https://www.racz.to/ (list item #7).

## Catalog / search / meta / episodes (TMDB proxy)

Racz's frontend uses baseURL `https://db.wecollege.net/3` — an open
TMDB proxy (verified live 2026-12-21). Catalog, search, meta
(with `external_ids,credits`) and episodes (TV season endpoint,
season 0 skipped) use plain TMDB JSON via `tmdbGet` in shared.ts.

Posts filter out News (10763), Reality (10764) and Talk (10767)
genres: daily episodes return 500 "No streams available" on every
Racz city backend. The "New Movies"/"New TV" rows also require
`vote_count.gte=150` (brand-new unindexed titles have no streams
anywhere).

## Streams (seed + encrypted payloads, ported from the player bundle)

Each city server resolves via `https://api.wecollege.net`:

1. `GET /seed?mediaId={tmdbId}` -> `{seed, ttlMs}` (30s TTL).
2. `GET /{city}/sources?title=..&mediaType=..&year=..&tmdbId=..&imdbId=..&seasonId=..&episodeId=..&totalSeasons=..&seed=..`
   -> base64url text. Decrypts (61-slot integer keystream seeded
   from FNV-1a(seed) XOR mediaId scramble; payload XOR keystream,
   4-byte "mvm1" magic stripped) to
   `{sources:[{quality,url}], subtitles:[{lang,language,url}]}`.
   On 401 the seed is refreshed once and the request retried
   (mirrors the site).

Both endpoints 403 without a FULL browser header set (UA +
Origin + Referer + sec-ch-ua trio + Sec-Fetch trio) — see
`BROWSER_HEADERS` in shared.ts. Signed media URLs additionally
require the playback Referer (`https://www.racz.to/{type}/{id}`),
which stream.ts attaches (403 without it, verified).

Servers: Tier 1 Miami/Boise (1080/720/480/2160 HLS + 24 VTT subs)
and Seattle (auto HLS). Tier 2 backups (Phoenix, Nashville,
Chicago, Portland, Reno, Oakland, Austin-English, Vegas) probe
automatically when tier 1 returns nothing, or always when
`enableExtraServers` is on. Tier 3 foreign dubs (Munich/Berlin
German, Paris French, Delhi Hindi, Cancun Spanish) behind
`enableForeignServers`. Atlanta (404 route) and Dallas (500 gate)
are dead upstream and excluded. Austin keeps only its English
source, Delhi only Hindi (mirrors the site).

Tests: custom live harness `test-racz-provider.js` ALL OK;
official `npm test -- racz` PASSED.
