# Cuebox Provider

Provider for https://cuebox.tv/ (list item #42). Verified
live 2026-12-21.

## Catalog / search / meta / episodes (site catalog API)

Cuebox is a vanilla-JS SPA backed by a same-origin catalog
API (its "reelix engine" frontend):

- `GET /api/catalog/browse?kind={movies|tv|anime|trending}&type={movie|tv}&sort={''|'new'|'rating'|'az'}&genre={genreName}&page=N&size=24`
  -> `{ items, total, page }` (TMDB-shaped items with
  `genreIds` and slugs). Genre filtering is by genre
  *name* (e.g. `genre=Sci-Fi`, TV `Action & Adventure`).
- `GET /api/catalog/search?q=&titlesOnly=1` -> `{ titles }`
  (no pagination server-side; page 2+ returns empty here)
- `GET /api/catalog/title/{movie|tv}/{tmdbId}` -> `{ item }`
  (full metadata: imdbId, genres, cast, creators, poster/
  backdrop paths, voteAverage, runtime, seasons for TV)
- `GET /api/catalog/title/tv/{tmdbId}/seasons/{n}`
  -> `{ episodes: [{ number, title, overview, still, ... }] }`
- `GET /api/catalog/resolve/{movie|tv}/{slug}` -> `{ id, type }`

Rows: Trending (kind=trending + type filter; small shelves
of 14 movies / 10 shows), Popular (kind=movies|tv
Featured), Top Rated (sort=rating), New (sort=new), Anime
(kind=anime), plus 19 genre shelves (page 1 movies,
page 2+ TV). TV rows are filtered in-code for
News/Talk/Reality/Soap; season 0 episodes are skipped.

Detail routes use slugs (`/{movie|tv}/{slug}` and
`/watch/{movie|tv}/{slug}`); meta resolves slugs to TMDB
ids via the resolve endpoint. Stream links are opaque:
`cuebox:movie:{id}`, `cuebox:tv:{id}:{season}:{episode}`;
series meta uses episodesLink `cuebox:menu:{id}`.

## Streams

The site's own playback (`GET /api/catalog/playback/...`
-> vidcore/vidlink/vidy/vidbolt/vidsrc/vidrock urls) is
iframe embeds only — embed pages carry no static m3u8
(playlists load via JS), so no playable media url exists
to hand the app player. Playback therefore resolves by
TMDB id, in order:

1. CinePro (farm backend, verified live):
   `GET https://www.chillflix.pw/api/cinepro/sources?type=&tmdbId=[&season=&episode=]`
   signed proxy HLS with quality/audio tags; cold-title
   retries with 2.5s pauses.
2. Jennifer (PunkFlix signed HLS; browser UA + Cinezo
   referer) and Zendaya (Yenime DASH; empty UA + Cinezo
   referer, skipped for downloads) — the shared
   Cinezo-family fallbacks. Both 403 from the sandbox IP
   (known ban), so they are unverified here; CinePro is
   the verified path.

Settings: `includeSubtitles=true`, `siteBaseUrl=""`,
`apiBaseUrl=""` (`https://cuebox.tv/api/catalog`),
`playerBaseUrl=""` (cinepro `https://www.chillflix.pw`).

Tests: custom live harness `test-cuebox-provider.js` —
ALL OK (catalog rows incl. slug-resolve meta, episodes,
CinePro Rive HLS for Dune: Part Two and GoT S1E1).
Official `npm test -- cuebox`: catalog/posts/meta/
episodes/stream all PASS (5/5).
