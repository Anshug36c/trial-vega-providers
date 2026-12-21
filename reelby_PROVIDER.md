# Reelby Provider

Provider for https://reelby.st/ (list item #77).
Verified live 2026-12-21.

## Catalog / search / meta / episodes

Reelby is a Next.js (vinext) site with a keyless
content API at `reelby.st/api` (verified live):

- `GET /api/discover?type={movie|tv}&sort={popular|rating|newest}&genre={name}&page=`
  → `{titles:[full objects], page, totalPages, totalResults}`.
  Genre must be a canonical TMDB genre **name**
  (numeric ids → 400; "Sci-Fi & Fantasy" → 400,
  use "Science Fiction"). Invalid sorts → 400.
- `GET /api/search?q=&page=` → same shape (paged).
- `GET /api/titles/{type}/{id}` → rich detail
  (absolute poster/backdrop/logo TMDB urls, genre
  names, cast[{name,character,photo}], `imdbId`,
  `score`, `isAnime`, `seasons` = plain count for TV).
- `GET /api/titles/tv/{id}/season/{n}` →
  `{episodes:[{number,title,overview,airDate,runtime,still}]}`.

Shelves map onto discover sorts (Popular Movies/TV
start one page in to differ from Trending). Anime
filters `isAnime===true` client-side over
tv/popular pages. Daily-broadcast genres
(News/Talk/Reality/Soap by name) filtered on TV.
Genre shelves: page 1 movies, page 2+ TV.
Post links `/movie/{id}`, `/tv/{id}`; stream links
`reelby:movie:{id}`, `reelby:tv:{id}:{season}:{episode}`,
`reelby:menu:{id}`.

## Streams

Own playback (`/api/playback`) resolves embed
pages — no static m3u8 driven. Playback resolves
by TMDB id, in order:

1. CinePro (farm backend, verified live):
   `GET https://www.chillflix.pw/api/cinepro/sources?type=&tmdbId=[&season=&episode=]`
   signed proxy HLS; cold-title retries.
2. Jennifer (PunkFlix signed HLS) and Zendaya (Yenime
   DASH, skipped for downloads) — shared Cinezo-family
   fallbacks; both 403 from the sandbox IP (known ban),
   CinePro is the verified path.

Settings: `includeSubtitles=true`, `siteBaseUrl=""`,
`apiBaseUrl=""` (`https://reelby.st/api`),
`playerBaseUrl=""` (cinepro
`https://www.chillflix.pw`).

Tests: custom live harness `test-reelby-provider.js` —
ALL OK. Official `npm test -- reelby`: PASSED 4/0
(episodes step skipped on random movie; harness
covers episodes).
