# Catflix Provider

Provider for https://catflix.mov/ (list item #12).

## Catalog / search / meta / episodes (TMDB proxy)

Catflix is a SvelteKit SPA. Its `/config.js` publishes an open
TMDB proxy worker, used for all catalog data (verified live
2026-12-21):

- `GET https://epfopf2vba.chandlerjaramillojxcs.workers.dev/3/{path}`
  — standard TMDB JSON pass-through (`discover/movie|tv`,
  `trending/all/week`, `search/multi`, `movie|tv/{id}` (+
  `append_to_response=external_ids,credits` for series imdb),
  `tv/{id}/season/{n}`).

Posts link to the site's media routes
(`/media/tmdb-movie-{id}-{slug}`, `/media/tmdb-tv-{id}-{slug}`).
Rows: Trending (`trending/all/week`), Popular Movies
(`discover/movie` by popularity), New Movies
(`primary_release_date.gte` current year + `vote_count.gte=150`),
Popular TV, New TV (same floors), Anime (`with_genres=16` +
`with_original_language=ja`), K-Dramas
(`with_original_language=ko`), plus 19 genre shelves (page 1 =
movies, page 2+ = TV). Discover results carry `genre_ids`, so
News (10763) / Talk (10767) / Reality (10764) / Soap (10766)
are filtered in-code on TV rows (no sources on any backend).
Season 0 (specials) episodes are skipped.

## Streams (Jennifer / Zendaya by TMDB id)

Catflix's own playback scrapers (FED API/Febbox, browser-extension
scrapers, built-in proxy) are reached through a Cap
proof-of-work signing layer on `edge.catflix.mov`
(`SOURCES_API_URL` in config.js: solve `/cap/...` -> `X-Token`
header; the `/cdn?tmdb=..&type=..` cache endpoint 401s unsigned).
The provider does not drive that layer. Instead it resolves the
title through the public Cinezo-family backends by TMDB id — the
identical, verified implementation used by the 7Movies/7Shows
providers:

- **Jennifer** — `GET https://punkflix.net/{movie/{id}|tv/{id}/{s}/{e}}.json`
  with browser UA + Referer `https://player.cinezo.live/embed/...`
  -> `stream.hls` on `media.punkflix.net`, `quality.resolution`,
  `audio[]`, `subtitles[]` (VTT). Playback needs the same headers.
- **Zendaya** — `GET https://proxy.yenime.net/{movie|tv}?id=..&mode=json&sources=zendaya&hevc=1`
  with an EMPTY User-Agent + Cinezo referer -> signed DASH
  `source.url`, emitted as type `dash` (skipped in download mode,
  which returns Jennifer only).

PunkFlix/Yenime rate-limit shared IPs in bursts (429/403), so the
JSON GETs retry once after 1.5s on a 429.

Stream links are opaque: `catflix:movie:{id}`,
`catflix:tv:{id}:{season}:{episode}`; series meta uses
episodesLink `catflix:menu:{id}`.

Settings: `includeSubtitles=true`, `apiBaseUrl=""` (site base for
post/web links), `tmdbBaseUrl=""` (Catflix TMDB proxy default
above).

Tests: custom live harness `test-catflix-provider.js` — all
catalog/search/meta/episodes checks PASS against the real proxy;
the three stream-source checks failed only because this sandbox
IP was 403-banned by punkflix.net/proxy.yenime.net at test time
(the identical stream code is verified live via the 7Movies
provider). Official `npm test -- catflix`: catalog/posts/meta/
episodes PASS, stream blocked by the same IP ban. Note the
official harness picks random titles/episodes, and a few
long-tail titles are unindexed on every backend — stream
resolution fails cleanly for those.
