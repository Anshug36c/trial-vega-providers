# Nxsha Provider

Provider for https://web.nxsha.app/ (list item #115).
Verified live 2026-12-21.

## Catalog

Nxsha is a Next.js (Turbopack) app. Its only
public JSON API is
`GET /api/home-feed?tabKey=&country=US`
→ `{sliderItems, fetchedSections:[{key,
contentType, heading, items:[{id,mediaType,
title,poster(full),genreIds,...}]}], ...}`.
tabKeys: `home`/`movies`, `tv`, `anime`.
Page-1 shelves use named feed sections
(`heroMovies`, `heroTV`, `latestMovies`,
`topRatedMovies`, `topRatedTV`,
`trendingCountryMovie/Tv`, anime
`trendingAnime`); deeper pages fall back to
TMDB-direct discover.

## Search / meta / episodes

Nxsha exposes no search/detail/season JSON
API (SSR pages only; `/api/search*`,
`/api/title/*` etc. 404), so search, genre
posts, meta and episodes use TMDB-direct
(the app's own metadata source — its pages
and feed carry TMDB image URLs, genreIds,
year/rating). Post links `/movie/{id}`,
`/tv/{id}`; stream links `nxsha:movie:{id}`,
`nxsha:tv:{id}:{season}:{episode}`,
`nxsha:menu:{id}`. The `ottMovie` feed
section (provider logos) is skipped.

## Streams

Own NxBox playback not driven. Playback
resolves by TMDB id, in order:

1. CinePro (farm backend, verified live):
   `GET https://www.chillflix.pw/api/cinepro/sources?type=&tmdbId=[&season=&episode=]`
   signed proxy HLS; cold-title retries.
2. Jennifer (PunkFlix signed HLS) and Zendaya
   (Yenime DASH, skipped for downloads) —
   shared Cinezo-family fallbacks; both 403
   from the sandbox IP (known ban), CinePro
   is the verified path.

Settings: `includeSubtitles=true`,
`siteBaseUrl=""`, `apiBaseUrl=""`
(`https://web.nxsha.app`), `playerBaseUrl=""`
(cinepro `https://www.chillflix.pw`).

Tests: custom live harness
`test-nxsha-provider.js` — ALL OK (feed
sections verified live). Official
`npm test -- nxsha`: PASSED . Episodes
step covered by the harness (official picks
random titles).
