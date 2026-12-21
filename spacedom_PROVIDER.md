# Spacedom Provider

Provider for https://spacedom.live/ (list item #27).

## Catalog / search / meta / episodes (own API)

Spacedom is a Vite/React SPA backed by its own API at
`https://api.spacedom.fun/api`, which returns TMDB-shaped
payloads (verified live 2026-12-21):

- `GET /movies/trending?window=week`, `/movies/popular`,
  `/movies/top_rated`, `/movies/now_playing`, `/movies/upcoming`,
  `/movies/genre/{id}?sort_by=popularity.desc&include_adult=false`
- `GET /tv/trending`, `/tv/popular`, `/tv/top_rated`,
  `/tv/on_the_air`, `/tv/airing_today`, `/tv/genre/{id}`
- `GET /movies/{id}` (imdb_id inline), `/tv/{id}`
  (external_ids.imdb_id), both with credits
- `GET /tv/{id}/season/{n}` -> `{ episodes: [...] }`
- `GET /search/multi?query=&include_adult=false`

Posts link to the site routes `/movie/{id}` and `/tv/{id}`
(watch URLs `/watch/{type}/{id}/...` also parse). Rows:
Trending/Popular/Top Rated Movies, Now Playing, Upcoming,
Trending/Popular/Top Rated TV, On The Air, Airing Today,
Anime (`tv/genre/16`), plus 19 genre shelves (page 1 =
movies via `/movies/genre/{id}`, page 2+ = TV). TV rows are
filtered in-code for News/Talk/Reality/Soap genre IDs.
Season 0 (specials) episodes are skipped.

## Streams (site's own /direct API — driven directly)

The site's first-party player resolves streams server-side
through its own API (verified live 2026-12-21):

- `GET /direct/servers` -> `{ servers: [{ id, name, available,
  standby?, relay?, relayOrigin?, sendReferer? }] }`
  First-party servers: Swift, Condor (standby), Plover
  (redirect relay), Osprey (sendReferer), Shrike, Skua (media
  relay), Finch, Petrel (media relay), Spacedom.
- `GET /direct/{server}/{movie|tv}/{tmdbId}[?season=&episode=]`
  -> `{ status: "ready", url?, playlistPath?, relay?,
  relayOrigin?, playbackHeaders?, quality?, languages?,
  subtitles: [{ id, path, language, label }], retryable }`,
  or `{ status: "unavailable", message }`, or
  `{ status: "client", clientResolve }` for client-gated
  servers (lumen-gate-v2 WASM seal, seeded-sources AES blob,
  embed-page scrape, opaque-origin) — those gates are NOT
  driven here; the provider uses the ready servers.

Ready forms:

- `url` — direct signed HLS. Relay servers wrap it through
  the site proxy exactly like the web client:
  `{relayOrigin}/proxy?u={url}&h={base64url(playblackHeaders JSON)}[&r=1|&d=1]`
  (`r=1` for redirect relays, `d=1` for manifest relays).
- `playlistPath` — relative to the API base (Swift); serves a
  master playlist with relative variant URLs
  (`?q=4k|1080p|720p|360p`).

All available servers are tried in parallel (with one retry
on `retryable` responses); up to the first 4 ready results in
server-list order are returned as HLS streams with quality
tags and mapped subtitles (`/subtitles/file/*.vtt` resolved
against the API base). Server labels use the site's names
(Swift, Finch, Condor, ...).

Stream links are opaque: `spacedom:movie:{id}`,
`spacedom:tv:{id}:{season}:{episode}`; series meta uses
episodesLink `spacedom:menu:{id}`.

Settings: `includeSubtitles=true`, `siteBaseUrl=""` (site
base for post/web links), `apiBaseUrl=""`
(`https://api.spacedom.fun/api` default).

Tests: custom live harness `test-spacedom-provider.js` — ALL
OK, including live stream resolution (Swift playlist +
Condor/Finch direct HLS with subtitles for Dune: Part Two;
Swift + Finch for GoT S1E1). Official `npm test --
spacedom`: catalog/posts/meta/stream PASS (episodes step
skipped on a randomly-picked movie; custom harness covers
episodes). Swift playlist variants and subtitle VTT files
verified serving 200 directly.
