# Reelix Provider

Provider for https://reelix.ac/ (list item #43; distinct
from Cuebox #42, which borrows its frontend engine).
Verified live 2026-12-21.

## Catalog / search / meta / episodes

- Movie rows + Anime: the site's SSR browse pages
  (`/movies?sort=popular|rating|newest&genre={tmdbId}&page=`,
  `/anime`), parsed from `media-card` articles
  (`data-type`/`data-id`/`data-title`/`data-poster`).
- TV rows (trending/popular/top-rated and genre page 2+):
  TMDB directly, so News/Talk/Reality/Soap are filtered
  in-code (the SSR `/tv` page leads with such shows).
  Trending Movies likewise uses TMDB `trending/movie/day`.
- Search: site API `GET /api/search?q=` -> `{ titles }`
  (no pagination; page 2+ empty here).
- Meta/episodes: TMDB directly (public bundle key;
  `tmdbApiKey`/`tmdbBaseUrl` overrides). Season 0 skipped.

Post links use numeric watch routes (`/watch/movie/{id}`,
`/watch/tv/{id}`), which the site serves directly (embed
servers listed server-side). Slug links
(`/{movie|tv}/{slug}`) are also parsed by meta: the TMDB
id is recovered from the watch page's embed urls.

Stream links are opaque: `reelix:movie:{id}`,
`reelix:tv:{id}:{season}:{episode}`; series meta uses
episodesLink `reelix:menu:{id}`.

## Streams

The site's own playback is iframe embeds only (vidcore/
vidlink/vidy/vidbolt/vidrock/vsembed/multiembed/zxc
server-rendered on watch pages; embed pages carry no
static m3u8). Playback resolves by TMDB id, in order:

1. CinePro (farm backend, verified live):
   `GET https://www.chillflix.pw/api/cinepro/sources?type=&tmdbId=[&season=&episode=]`
   signed proxy HLS; cold-title retries.
2. Jennifer (PunkFlix signed HLS) and Zendaya (Yenime
   DASH, skipped for downloads) — shared Cinezo-family
   fallbacks; both 403 from the sandbox IP (known ban),
   CinePro is the verified path.

Settings: `includeSubtitles=true`, `siteBaseUrl=""`,
`apiBaseUrl=""` (`https://reelix.ac/api`),
`playerBaseUrl=""` (cinepro
`https://www.chillflix.pw`), `tmdbBaseUrl=""`,
`tmdbApiKey=""` (bundled-key default).

Tests: custom live harness `test-reelix-provider.js` —
ALL OK (SSR rows, TMDB TV rows with daily filtering,
search, meta, episodes, CinePro Rive HLS for Dune: Part
Two and GoT S1E1). Official `npm test -- reelix`:
catalog/posts/meta/stream PASS (episodes step skipped on
a randomly-picked movie; custom harness covers episodes).
