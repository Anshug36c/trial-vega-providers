# Fprime Provider

Provider for https://fprime.at/ (list item #16).

## Catalog / search / meta / episodes (TMDB proxy)

Fprime is a Vite SPA. Its bundle publishes an open TMDB proxy
(`https://db.insidethisplaceiswarm.cc/3`, verified live
2026-12-21):

- `GET https://db.insidethisplaceiswarm.cc/3/{path}` — standard
  TMDB JSON pass-through (`discover/movie|tv`,
  `trending/all/week`, `search/multi`, `movie|tv/{id}`,
  `/tv/{id}/season/{n}`).

Posts link to the site's watch routes (`/watch/movie/{id}`,
`/watch/tv/{id}/1/1`). Rows: Trending (`trending/all/week`),
Popular Movies (`discover/movie` by popularity), New Movies
(`primary_release_date.gte` current year + `vote_count.gte=150`),
Popular TV, New TV (same floors), Anime (`with_genres=16` +
`with_original_language=ja`), K-Dramas
(`with_original_language=ko`), plus 19 genre shelves (page 1 =
movies, page 2+ = TV). Discover results carry `genre_ids`, so
News (10763) / Talk (10767) / Reality (10764) / Soap (10766)
are filtered in-code on TV rows. Season 0 (specials) episodes
are skipped.

## Streams (Astra primary; Jennifer/Zendaya fallback)

The site's built-in source is **Astra** (copied from the Fprime
Watch bundle, functions `kf`/`Cf`):

- `GET https://serverone.insidethisplaceiswarm.cc/astra?tmdbId={id}&type={movie|tv}[&seasonId=&episodeId=]`
  -> `{sources:{Astra:{url:<payload>}}}`.
- The payload is either a plain URL or an AES-256-GCM encrypted
  URL with an `as_` prefix (hex: 12-byte IV || ciphertext ||
  16-byte tag; key published in the bundle). `stream.ts`
  implements the CTR half of AES-GCM in plain JS (no native
  crypto dependency) and verifies the plaintext is an https
  `.m3u8` URL before returning it. Verified live for Dune:
  Part Two and Game of Thrones S1E1 (decrypts to a signed
  `stream.hls.lol` master playlist).

If Astra has no source for a title, the provider falls back to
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
  mode).

PunkFlix/Yenime rate-limit shared IPs in bursts (429/403), so
those JSON GETs retry once after 1.5s on a 429.

Stream links are opaque: `fprime:movie:{id}`,
`fprime:tv:{id}:{season}:{episode}`; series meta uses
episodesLink `fprime:menu:{id}`.

Settings: `includeSubtitles=true`, `apiBaseUrl=""` (site base
for post/web links), `tmdbBaseUrl=""` (db.insidethisplaceiswarm.cc
default above).

Tests: custom live harness `test-fprime-provider.js` — all
catalog/search/meta/episodes checks PASS against the real
proxy; Astra movie/episode stream checks PASS live (primary
source). The optional Jennifer/Zendaya fallback checks failed
only because this sandbox IP is 403-banned by
punkflix.net/proxy.yenime.net at test time (identical code is
verified live via the 7Movies provider). Official
`npm test -- fprime`: catalog/posts/meta/episodes PASS; the
random-title stream step failed for a title with no Astra
source while the fallbacks were banned. The official harness
picks random titles/episodes, and a few long-tail titles are
unindexed on every backend — stream resolution fails cleanly
for those.
