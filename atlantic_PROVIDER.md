# Atlantic Provider

Provider for https://atlantic.st/ (list item #15).

## Catalog / search / meta / episodes (TMDB proxy)

Atlantic is a Vite SPA. Its bundle publishes an open TMDB proxy
(`const pQ = "https://db.hls.lol/3"`, verified live 2026-12-21):

- `GET https://db.hls.lol/3/{path}` — standard TMDB JSON
  pass-through (`discover/movie|tv`, `trending/all/week`,
  `search/multi`, `movie|tv/{id}`, `/tv/{id}/season/{n}`).
  Image CDN also proxied (`db.hls.lol/t/p`); `image.tmdb.org`
  used for post art.

Posts link to the site's detail routes `/movie/{id}`,
`/tv/{id}`. Rows: Trending (`trending/all/week`), Popular
Movies (`discover/movie` by popularity), New Movies
(`primary_release_date.gte` current year + `vote_count.gte=150`),
Popular TV, New TV (same floors), Anime (`with_genres=16` +
`with_original_language=ja`), K-Dramas
(`with_original_language=ko`), plus 19 genre shelves (page 1 =
movies, page 2+ = TV). Discover results carry `genre_ids`, so
News (10763) / Talk (10767) / Reality (10764) / Soap (10766)
are filtered in-code on TV rows. Season 0 (specials) episodes
are skipped.

## Streams (Stellar primary; Jennifer/Zendaya fallback)

The site's built-in source is **Stellar** (vixsrc.to), copied
from the site bundle (function `Y0e` + helpers):

1. `GET https://vixsrc.to/api/movie/{tmdbId}` (or
   `/api/tv/{tmdbId}/{season}/{episode}`) with Referer
   `https://vixsrc.to/` -> JSON `{src}`.
2. `GET https://vixsrc.to{src}` (HTML Accept) -> embed page
   containing `window.masterPlaylist = {.., url: '...',
   params: {token, expires, asn}}`.
3. Signed URL built as
   `{url}?token={token}&expires={expires}[&asn={asn}][&h=1]&lang=en`
   (`&h=1` only when the page advertises `window.canPlayFHD =
   true` or the src has `canPlayFHD=1`). Playback needs the
   vixsrc Referer header.

If Stellar is unavailable (vixsrc.to is Cloudflare-403'd from
this sandbox IP), the provider falls back to the public
Cinezo-family backends by TMDB id — the identical, verified
implementation used by the 7Movies/7Shows/Catflix providers:

- **Jennifer** — `GET https://punkflix.net/{movie/{id}|tv/{id}/{s}/{e}}.json`
  with browser UA + Referer `https://player.cinezo.live/embed/...`
  -> `stream.hls` on `media.punkflix.net`, `quality.resolution`,
  `audio[]`, `subtitles[]` (VTT).
- **Zendaya** — `GET https://proxy.yenime.net/{movie|tv}?id=..&mode=json&sources=zendaya&hevc=1`
  with an EMPTY User-Agent + Cinezo referer -> signed DASH
  `source.url`, emitted as type `dash` (skipped in download mode,
  which returns Stellar/Jennifer only).

PunkFlix/Yenime rate-limit shared IPs in bursts (429/403), so
the JSON GETs retry once after 1.5s on a 429.

Stream links are opaque: `atlantic:movie:{id}`,
`atlantic:tv:{id}:{season}:{episode}`; series meta uses
episodesLink `atlantic:menu:{id}`.

Settings: `includeSubtitles=true`, `apiBaseUrl=""` (site base
for post/web links), `tmdbBaseUrl=""` (db.hls.lol default
above).

Tests: custom live harness `test-atlantic-provider.js` — all
catalog/search/meta/episodes checks PASS against the real
proxy; the three stream-source checks failed only because this
sandbox IP is 403-banned by vixsrc.to, punkflix.net and
proxy.yenime.net at test time (identical Jennifer/Zendaya code
is verified live via the 7Movies provider; the Stellar flow is
copied verbatim from the site's own bundle). Official
`npm test -- atlantic`: catalog/posts/meta/episodes PASS,
stream blocked by the same IP bans. Note the official harness
picks random titles/episodes, and a few long-tail titles are
unindexed on every backend — stream resolution fails cleanly
for those.
