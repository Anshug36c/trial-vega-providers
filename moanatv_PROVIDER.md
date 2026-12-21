# MoanaTV Provider

Provider for https://moanatv.lfmx.app/beta (list item #40;
moanatv.live #39 is the same site behind a Cloudflare
challenge, and rentry.co/moanatv #41 is its links page).
Verified live 2026-12-21.

## Catalog / search / meta / episodes (site TMDB proxy)

The SPA is backed by `https://stream.lfmx.app`:

- `GET /api/tmdb?path={tmdbPath}&language=en-US&{params}`
  — TMDB-shaped JSON for trending/popular/top_rated/
  now_playing lists, `discover/movie|tv` genre shelves,
  `search/multi`, detail (`append_to_response=
  external_ids,credits`) and seasons. This single proxy
  backs posts, search, meta and episodes.
- TV rows are filtered in-code for News/Talk/Reality/Soap
  genres; season 0 (specials) episodes are skipped.

Watch routes carry Hashids-encoded TMDB ids:
`/movie/watch/{hashid}`, `/tv/watch/{hashid}` (bare numeric
ids 404). `shared.ts` contains a faithful port of the
site's codec (shuffled alphabet, minLength 8, blocklist
retry; verified against the site's own JS:
693134 -> `Qee0FA48`, 1399 -> `aj4tNvLS`), including the
site's canonical-encoding validation on decode.

Stream links are opaque: `moanatv:movie:{id}`,
`moanatv:tv:{id}:{season}:{episode}`; series meta uses
episodesLink `moanatv:menu:{id}`.

## Streams

Primary — the rivestream scrapper the site's player
queries for its Citadel/Vanguard servers:

- `GET https://scrapper.rivestream.app/api/provider?provider={citadel|vanguard}&id={tmdbId}[&season=&episode=]`
  -> `{ data: { sources: [{ url, quality: "720p | English",
  source: "Citadel", format: "hls" }], captions: [{ file,
  label, language }] } }`

Citadel is tried first (per quality x audio-language
signed HLS variants, deduped by server+quality+language,
VTT captions mapped), then Vanguard. The site's own
`/api/v/*` server-list lookups require a Turnstile pass
token (403 `{"error":"pass"}`) and are not driven; the CNO
relay (`relay.lfmx.app/cno/pass.js`) returned 502 from the
sandbox and its data-URI playlist playback is not used.

Fallback: the farm cinepro backend
(`https://www.chillflix.pw/api/cinepro/sources`, as in
Chillflix/Vuflix), retried twice on cold titles.

Settings: `includeSubtitles=true`, `siteBaseUrl=""`
(`https://moanatv.lfmx.app`), `apiBaseUrl=""`
(`https://stream.lfmx.app/api`), `scrapperBaseUrl=""`
(`https://scrapper.rivestream.app`), `playerBaseUrl=""`
(cinepro fallback `https://www.chillflix.pw`).

Tests: custom live harness `test-moanatv-provider.js` —
ALL OK, including live Citadel HLS streams with captions
for Dune: Part Two (6 variants) and GoT S1E1, and hashid
vector checks against the site codec. Official
`npm test -- moanatv`: catalog/posts/meta/stream PASS
(episodes step skipped on a randomly-picked movie; custom
harness covers episodes). One Citadel playlist was also
fetched directly (200, valid m3u8).
