# 111Flix Provider

Provider for https://111flix.net/ (list item #20).

## Catalog / search / meta / episodes (TMDB direct)

111Flix is a Next.js SPA. Its bundles call TMDB directly with
a public api_key hardcoded in the JS (`a46c...fad7e1`,
verified live 2026-12-21). The provider uses the same key as
its default, with `tmdbApiKey` / `tmdbBaseUrl` settings to
override.

Posts link to the site's watch routes `/watch/movie/{id}` and
`/watch/tv/{id}/1/1` (`?uhd=1` variant ignored). Rows:
Trending (`trending/all/week`), Popular Movies
(`discover/movie` by popularity), New Movies
(`primary_release_date.gte` current year + `vote_count.gte=150`),
Popular TV, New TV (same floors), Anime
(`with_genres=16` + `with_original_language=ja`), K-Dramas
(`with_original_language=ko`), plus 19 genre shelves (page 1 =
movies, page 2+ = TV). Discover results carry `genre_ids`, so
News (10763) / Talk (10767) / Reality (10764) / Soap (10766)
are filtered in-code on TV rows. Season 0 (specials) episodes
are skipped.

## Streams (Jennifer/Zendaya by TMDB id)

The site's watch page embeds iframe players (VidQueen
default, VidRift, Cinezo, VidCine, VidMario, VidGold,
111movies, Vidora, VideoEasy, ...) by TMDB id — iframe pages,
not direct media URLs — so the provider resolves the same
title through the public Cinezo-family backends by TMDB id,
the identical verified implementation used by the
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

Stream links are opaque: `111flix:movie:{id}`,
`111flix:tv:{id}:{season}:{episode}`; series meta uses
episodesLink `111flix:menu:{id}`.

Settings: `includeSubtitles=true`, `apiBaseUrl=""` (site base
for post/web links), `tmdbBaseUrl=""` (official TMDB default),
`tmdbApiKey=""` (bundled-key default).

Tests: custom live harness `test-111flix-provider.js` — all
catalog/search/meta/episodes checks PASS against the real
TMDB API; the three stream-source checks failed only because
this sandbox IP is 403-banned by punkflix.net/proxy.yenime.net
at test time (identical code is verified live via the
7Movies provider). Official `npm test -- 111flix`:
catalog/posts/meta/episodes PASS, stream blocked by the same
IP ban. Note the official harness picks random
titles/episodes, and a few long-tail titles are unindexed on
every backend — stream resolution fails cleanly for those.
