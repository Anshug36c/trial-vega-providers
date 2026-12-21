# 7Shows Provider

Provider for https://7shows.st/ (list item #10). Sibling site of 7Movies (#9) on the same platform/API; provider code is a clone of providers/sevenmovies with base-URL/name changes.

## Catalog / search / meta / episodes (site JSON API)

7Shows is a Next.js site (sibling of 7movies.mn on the same platform — shared API shapes,
catalog data, Vidrift player, and 4KHDHub download rows verified
identical live 2026-12-21). Its data layer is a JSON API on the
site origin (verified live 2026-12-21):

- `GET /api/discover?type={movie|tv}&page={n}[&genre={id}]`
  `[&lang={ja|ko}][&year={yyyy}]`
  -> `{items[20], page, totalPages:500, totalResults}`; items carry
  `id, title (name for tv), year, releaseDate, rating, mediaType,
  genre, poster, backdrop, logo`. `genre`/`lang`/`year` are
  honored server-side; `sort`-family params are ignored, and an
  invalid genre id is silently ignored (unfiltered), so genre
  shelves use valid numeric TMDB ids.
- `GET /api/search?q={q}` -> `{results, people}` (unpaged).
- `GET /api/detail?id={id}&type={movie|tv}` -> `{detail, episodes}`
  (TMDB-shaped). Movie detail includes `imdb_id`; TV detail does
  NOT — the provider fills TV `imdbId` from the open TMDB proxy
  `db.wecollege.net/3/tv/{id}?append_to_response=external_ids`
  (same proxy the Racz provider uses).
- `GET /api/tv/{id}/season/{n}` -> `{episodes:[...]}` (unknown
  season -> 200 with empty list).

Posts link to the site's own routes (`/movie/{id}`, `/tv/{id}`).
Rows: Trending (top movies interleaved with daily-filtered TV —
there is no multi-type trending endpoint), Popular Movies,
New Movies (`year=current`), Popular TV, New TV
(`year=current`), Anime (`type=tv&genre=16&lang=ja`), K-Dramas
(`type=tv&lang=ko`), plus 19 genre shelves (page 1 = movies,
page 2+ = TV). Discover items carry no genre ids / vote counts,
so TV rows and the New rows run a light `/api/detail` filter:
News (10763) / Talk (10767) / Reality (10764) / Soap (10766)
are excluded from TV rows (daily serials such as Coronation
Street / EastEnders have no sources on any backend), and the
New rows additionally require `vote_count >= 150` so brand-new
unindexed titles don't surface. Season 0 (specials) episodes are
skipped.

## Streams (Jennifer / Zendaya / direct files)

The site's own player is a custom Vidrift embed
(`embed.vidrift.net/embed2/play#type=...&waitForGrant=1`) gated by
a per-title token (`POST /api/playback-token
{tmdbId:number,type,season,episode}` — full browser header set
required; result is a ~7-day JWT). The subsequent `/api/boot/*`
calls are Cloudflare-403'd for non-browser clients, so the
provider does not drive the Vidrift player. Instead it resolves
the same title through the public backends behind the site's
listed fallback embeds (the Cinezo-player family — the same
backend URL templates the ArrowTV/Cinezo providers use) plus the
site's own direct-file downloads:

- **Jennifer** — `GET https://punkflix.net/{movie/{id}|tv/{id}/{s}/{e}}.json`
  with browser UA + Referer `https://player.cinezo.live/embed/...`
  (403 without the referer) -> `stream.hls` on
  `media.punkflix.net`, `quality.resolution`, `audio[]`,
  `subtitles[]` (VTT). Playback of the HLS needs the same browser
  UA + Cinezo referer headers.
- **Zendaya** — `GET https://proxy.yenime.net/{movie|tv}?id=..&mode=json&sources=zendaya&hevc=1`
  with an EMPTY User-Agent + Cinezo referer (browser UA 403s) ->
  `source.url`, a signed DASH manifest on the same host. Emitted
  as type `dash` with the empty-UA headers; skipped in download
  mode.
- **Direct files (4KHDHub)** — `GET /api/downloads?id=&type=[&season&episode]`
  -> `{rows:[{file,quality,size,languages,tags,source,token}]}`;
  `GET /api/downloads/file?t={token}` -> `{url}`, a presigned
  Cloudflare R2 `.mkv` URL (5h validity; GET+Range verified 206,
  HEAD is 403). The token exchange is rate-limited (HTTP 429
  under bursts), so exchanges are done sequentially, cached
  in-module for 30 minutes, with one retry after a pause. In
  normal playback the best file per quality (up to two) is
  appended after Jennifer/Zendaya; in download mode these direct
  files are the only sources returned (up to six rows as listed).

PunkFlix/Yenime also rate-limit shared IPs (429/403 bursts), so
the JSON GETs retry once after 1.5s on a 429.

The site's other listed embeds (VidQueen/Vidy/Atlantic/VidBolt/
Vidly) are iframe pages, not direct media, and are not returned;
Jennifer/Zendaya already cover their backends.

Stream links are opaque: `7shows:movie:{id}`,
`7shows:tv:{id}:{season}:{episode}`; series meta uses
episodesLink `7shows:menu:{id}`.

Settings: `enableDirectFiles=true` (append direct files in
normal playback; download mode always returns them),
`includeSubtitles=true`, `apiBaseUrl=""`, `tmdbBaseUrl=""`
(`db.wecollege.net/3` default).

Tests: custom live harness `test-7shows-provider.js` — all catalog/search/meta/episodes checks PASS and direct-file streams verified live (Dune: Part Two 4KHDHub 2160p/1080p, download mode). The Jennifer/Zendaya paths are byte-identical to the verified sevenmovies implementation; at test time this sandbox IP was rate-limited by punkflix.net/proxy.yenime.net (429/403, plus a 429 from 7shows.st itself under burst detail calls), so those two sources could not be re-verified live from here — official `npm test -- 7shows` passed catalog/posts/meta/episodes and failed only on a random Doraemon episode with no direct files while the backends were banned. Note the official harness picks random titles/episodes, and a few long-tail titles are unindexed on every backend (e.g. Ninja Boy Rantaro S1E1 404s everywhere) — stream resolution fails cleanly for those.