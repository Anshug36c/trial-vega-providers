# BingeBang Provider

Provider for https://bingebang.sx/ (list item #30; mirror
bingebang.club).

## Catalog / search / meta / episodes (site API)

BingeBang serves its catalog from a same-origin JSON API
(verified live 2026-12-21):

- `GET /api/list/trending_movie_week`, `list/movie_popular`,
  `list/movie_top_rated`, `list/movie_now_playing`,
  `list/trending_tv_week`, `list/tv_popular`,
  `list/tv_top_rated`, `list/tv_on_the_air` — `{ results }`
  with `?limit=` (page param ignored; page 2+ of those rows
  falls back to discover)
- `GET /api/discover/{movie|tv}?genres=&sort=&page=` —
  sorts: `popularity.desc`, `date.desc`, `date.asc`,
  `vote_average.desc`, `date_found` (movies only; for TV
  `date_found` returns episode-level items)
- `GET /api/movie/{id}` / `/api/tv/{id}` — detail with
  credits, keyed by INTERNAL ids (not TMDB ids); no
  imdb/tmdb ids in payloads
- `GET /api/tv/{id}/season/{n}` -> `{ episodes: [...] }`
- `GET /api/search/multi?query=` — requires an
  `X-BB-Search` header whose token comes from the
  `<meta name="bb-st">` tag of a rendered page; on 403 the
  client refetches `/help?st=...` for a fresh token and
  retries (mirrored in shared.ts `apiGet`)

The API 403s non-browser header sets, so requests carry a
full Chrome header block (User-Agent + sec-ch-ua* +
Sec-Fetch-*), verified live. Indian-daily genres
(News/Talk/Reality/Soap) are filtered in-code on TV rows;
season 0 episodes are skipped.

Posts link to the site's watch slugs with the internal id
appended: `/movie/watch/{slug}?bbid={id}` /
`/tv/watch/{slug}?bbid={id}`; meta parses `bbid` back out.

## Streams (Jennifer/Zendaya via TMDB-id resolution)

The site's own playback cannot be driven from a provider:
play pages (`/movie/play/{slug}`, `/tv/play/{slug}/{s}/{e}`)
sit behind a Cloudflare interactive challenge, and
`/api/player/sources` / `/api/download/links` require a
per-title ticket + Cloudflare Turnstile token minted in
those pages (verified live 2026-12-21 — player/sources
403s without them; download/config returns ticket+salt+
Turnstile siteKey). So, like the Catflix provider, streams
resolve through the public Cinezo-family backends by TMDB
id — but BingeBang ids are internal, so meta/episodes first
resolve the title's TMDB id via a title+year TMDB search
(`resolveTmdbId` in shared.ts; bundled public TMDB key by
default, `tmdbApiKey` setting overrides; result also fills
meta's tmdbId/imdbId). Stream links embed the TMDB id when
resolved (`bingebang:movie:{tmdbId}`,
`bingebang:tv:{tmdbId}:{s}:{e}`) or a title+year query form
(`bingebang:movie:t:{title}:{year}`, ...) that stream.ts
resolves at playback time.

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

Settings: `includeSubtitles=true`, `siteBaseUrl=""` (post/web
links), `apiBaseUrl=""` (`https://bingebang.sx/api` default),
`tmdbApiKey=""` (bundled-key default for id resolution).

Tests: custom live harness `test-bingebang-provider.js` —
all catalog/search/meta/episodes checks PASS (including
bb-st search flow and TMDB resolution: The Matrix
internal 1 -> TMDB 603/tt0133093; Breaking Bad internal 1 ->
tt0903747, episode links on TMDB 1396); the five
stream-source checks failed only because this sandbox IP is
403-banned by punkflix.net/proxy.yenime.net at test time.
Official `npm test -- bingebang`: catalog/posts/meta/
episodes PASS, stream blocked by the same IP ban (random
title still resolved to its TMDB id correctly).
