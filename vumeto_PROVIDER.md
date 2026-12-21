# Vumeto Provider

Provider for https://vumeto.live/ (list item #8).

## Catalog / search / meta / episodes (site JSON API)

Vumeto is a vanilla-JS SPA (no Next). Its data layer is a JSON API
on the site origin (verified live 2026-12-21):

- `GET /api/home` -> `{items}` (45 curated items)
- `GET /api/trending?type=all&window=week` -> `{items}` (11)
- `GET /api/search?q={q}` -> `{items}`
- `GET /api/title?id={id}&type={movie|tv}` -> `{item}` (full detail:
  poster/backdrop/logo, genres, cast{name,character}, rating,
  runtime, countries, studios — but NO imdb id)
- `GET /api/season?id={id}&season={n}` -> `{episodes:[{number,title,
  overview,image,runtime,airDate}]}` (season defaults to 1)
- `GET /catalog.json` -> 48-item seed catalog used for genre shelves

Posts link to the site's hash routes (`#/movies/{id}`,
`#/series/{id}`, `#/anime/{id}`). Rows are the site's curated
shelves (trending/spotlight/popular-movies/marvel/anime/series/
top-picks); genre shelves filter both pools by genre name. The
pools have no pagination params, so pages rotate the pool order.
News/Talk/Reality genres are filtered (no sources anywhere).
`imdbId` is filled in from the `db.wecollege.net/3` TMDB proxy
(same one the Racz provider uses).

## Streams (player session + /_player/resolve)

The player host `player.vumeto.live` mints a per-title session
token in each embed page's meta tag (`vumeto-session`); tokens are
scoped to the embed path and rotate per page load, so stream.ts
mints one per call. Then:

```
GET /_player/resolve?type=..&id=..[&season&episode]&provider={slug}
    header X-Vumeto-Session: {token}
  -> { sources: [{url, directUrl?, type, quality, language,
                  subtitles:[{lang,label,url}]}],
       providers: [{id, name, status, audioOptions?}] }
```

Configured providers and what is playable outside the iframe:

- **Astra** (`stream-library`) — `media.vumeto.live` playlist
  generator links (`.../index.m3u8?v=...`, TV `master.m3u8`).
  200 with no headers. Quality usually `auto`/`1600p`.
- **Kumo** (`uwu`) — use `directUrl` (signed kwsvon HLS, plays with
  plain GET). The relay `/media/{id}/index.m3u8` and its subtitles
  403 "Media is available inside the player". Episodes have no
  directUrl (relay-only). Hindi audio via `&audio={key}` (opt-in).
- **Vega** (`vidy-miami`) — relay-only multi-quality HLS, 403
  outside the player. Opt-in (`enableRelayServers`).
- **Orion** (`moviebox-0930`) — relay mp4s + relay subtitles;
  directUrls 428/429. Opt-in relay only.
- **Flux** (`streamm4u`) — 503 `no_sources` on probed titles.
- **Zen · Anime** (`aniembed`) — returns `aniembed.se/e/{id}/{ep}`
  embed pages (Sub/Dub) — webview only, opt-in (`enableAnimeEmbeds`).
- Vault/Nova/Atlas — not configured on the host (`/_player/health`).

Anime series (kind=anime) route to `vumeto:anime-tv:` links;
stream-library 503s for them and aniembed is the anime source.

Tests: custom live harness `test-vumeto-provider.js` ALL OK;
official `npm test -- vumeto` PASSED.
