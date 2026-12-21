# ShuttleTV Provider

Provider for https://shuttletv.pk/ (list item #17).

## Catalog / search / meta / episodes (TMDB direct)

ShuttleTV is a Next.js SPA. Its bundle's `fetchTMDB` helper
calls TMDB directly with a public api_key
(`https://api.themoviedb.org/3{path}?api_key=...&language=en`,
verified live 2026-12-21). The provider uses the same public
key by default (setting `tmdbApiKey` overrides it; setting
`tmdbBaseUrl` can point at a proxy mirror instead).

Posts link to the site's watch routes: `/watch/{id}` for
movies and `/watch/{id}?s=1&e=1` for series (the s/e query is
what makes the site treat a watch URL as a series). Rows:
Trending (`trending/all/week`), Popular Movies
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

The site embeds the CineSrc player
(`https://cinesrc.st/embed/{movie|tv}/{id}?s=&e=`). CineSrc's
own stream endpoint is gated by a WASM challenge token
(POST `/api/q0sbvslkjwk6` with a `challenge` field minted by
donut.js, then decrypted client-side), and its Febbox sources
need a user Febbox token — so the provider does not drive
CineSrc's player. Instead it resolves the same title through
the public Cinezo-family backends by TMDB id — the identical,
verified implementation used by the 7Movies/7Shows/Catflix
providers:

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

Stream links are opaque: `shuttletv:movie:{id}`,
`shuttletv:tv:{id}:{season}:{episode}`; series meta uses
episodesLink `shuttletv:menu:{id}`.

Settings: `includeSubtitles=true`, `apiBaseUrl=""` (site base
for post/web links), `tmdbBaseUrl=""` (official TMDB default),
`tmdbApiKey=""` (bundle public key default).

Tests: custom live harness `test-shuttletv-provider.js` — all
catalog/search/meta/episodes checks PASS against the real
TMDB API; the three stream-source checks failed only because
this sandbox IP is 403-banned by punkflix.net/proxy.yenime.net
at test time (identical code is verified live via the 7Movies
provider). Official `npm test -- shuttletv`:
catalog/posts/meta/episodes PASS, stream blocked by the same
IP ban. Note the official harness picks random titles/episodes,
and a few long-tail titles are unindexed on every backend —
stream resolution fails cleanly for those.
