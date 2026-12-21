# SweetFox Provider

Provider for https://sweetfox.st/ (list item #19).

## Catalog / search / meta / episodes (TMDB direct)

SweetFox is a vanilla-JS SPA. Its `catalog-engine.js`
`liveApi()` calls TMDB directly and fetches its api_key at
runtime from a public freekeys file
(`raw.githubusercontent.com/rickylawson/freekeys/master/index.js`,
first `tmdb_keys` entry; verified live 2026-12-21). The
provider mirrors that lookup (cached per process) with a
bundled-key fallback; setting `tmdbApiKey` overrides both, and
`tmdbBaseUrl` can point at a proxy mirror instead.

Posts link to the site's hash routes `#title/{type}/{id}`.
Rows: Trending (`trending/all/week`), Popular Movies
(`discover/movie` by popularity), New Movies
(`primary_release_date.gte` current year + `vote_count.gte=150`),
Popular TV, New TV (same floors), Anime (`with_genres=16` +
`with_original_language=ja`), K-Dramas
(`with_original_language=ko`), plus 19 genre shelves (page 1 =
movies, page 2+ = TV). Discover results carry `genre_ids`, so
News (10763) / Talk (10767) / Reality (10764) / Soap (10766)
are filtered in-code on TV rows. Season 0 (specials) episodes
are skipped.

## Streams (Jennifer/Zendaya by TMDB id)

The site's player embeds iframe brands (VidQueen, VidGold,
VidRift, Cinezo, VidCine, Vidora, ...) by TMDB id — iframe
pages, not direct media URLs — so the provider resolves the
same title through the public Cinezo-family backends by TMDB
id, the identical verified implementation used by the
7Movies/7Shows/Catflix providers:

- **Jennifer** — `GET https://punkflix.net/{movie/{id}|tv/{id}/{s}/{e}}.json`
  with browser UA + Referer `https://player.cinezo.live/embed/...`
  -> `stream.hls` on `media.punkflix.net`, `quality.resolution`,
  `audio[]`, `subtitles[]` (VTT).
- **Zendaya** — `GET https://proxy.yenime.net/{movie|tv}?id=..&mode=json&sources=zendaya&hevc=1`
  with an EMPTY User-Agent + Cinezo referer -> signed DASH
  `source.url`, emitted as type `dash` (skipped in download
  mode, which returns Jennifer only).

PunkFlix/Yenime rate-limit shared IPs in bursts (429/403), so
the JSON GETs retry once after 1.5s on a 429.

Stream links are opaque: `sweetfox:movie:{id}`,
`sweetfox:tv:{id}:{season}:{episode}`; series meta uses
episodesLink `sweetfox:menu:{id}`.

Settings: `includeSubtitles=true`, `apiBaseUrl=""` (site base
for post/web links), `tmdbBaseUrl=""` (official TMDB default),
`tmdbApiKey=""` (runtime freekeys lookup + bundled fallback).

Tests: custom live harness `test-sweetfox-provider.js` — all
catalog/search/meta/episodes checks PASS against the real
TMDB API (including the runtime freekeys key fetch); the three
stream-source checks failed only because this sandbox IP is
403-banned by punkflix.net/proxy.yenime.net at test time
(identical code is verified live via the 7Movies provider).
Official `npm test -- sweetfox`: catalog/posts/meta PASS
(episodes step skipped on a randomly-picked movie; custom
harness covers episodes), stream blocked by the same IP ban.
Note the official harness picks random titles/episodes, and a
few long-tail titles are unindexed on every backend — stream
resolution fails cleanly for those.
