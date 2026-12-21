# ArrowTV Provider

Vega provider for [arrowtv.net](https://arrowtv.net) — a TMDB-keyed
Next.js streaming frontend. Added 2026-12-21 as the third provider in
this repo (after Internet Archive and AniRaku). The user-supplied site
list will be added one at a time; each lands as its own commit.

## How it works

ArrowTV itself does not host video. Its pages are TMDB metadata
front-ends; playback delegates to `player.cinezo.live/embed/...`
("Cinezo"), whose player bundle resolves each TMDB ID against six
internal server backends. This provider re-implements that resolution
directly (the URL templates below were read out of the Cinezo embed
bundle and verified live):

| Server | Backend | Format | Notes |
| --- | --- | --- | --- |
| Jennifer 4K | `punkflix.net/{movie/{id}\|tv/{id}/{s}/{e}}.json` | HLS | `stream.hls` on `media.punkflix.net`; quality from `quality.resolution`; English VTT subs. **Requires browser UA + Cinezo referer.** |
| Zendaya | `proxy.yenime.net/...?sources=zendaya&hevc=1` | DASH | Signed `manifest.mpd` URL. **Requires EMPTY UA + Cinezo referer.** Returned as type `dash` (dropped when `isDownload`). |
| Anne | `q.vidgold.vip/pk/.../index.m3u8` | HLS | Direct playlist. Currently 404s ("not on bloodstone"). Setting-gated. |
| Berlin / Sadie (Hindi) | `proxy1.flikhub.net/...?sources=berlin\|sadie&hevc=1` | HLS | Proxy-wrapped quality variants + VTT subtitle sets (Sadie: ~96-118 tracks). **Requires EMPTY UA + Cinezo referer.** Berlin currently 502s upstream; Sadie videos serve. Setting-gated (off by default). |
| Scarlet | `proxy.yenime.net/...?sources=scarlet` | — | 404s. Deliberately not probed. |

### The User-Agent quirk (important)

The backends sit behind Cloudflare bot rules that key on the
User-Agent **in opposite directions** (verified live):

- PunkFlix / VidGold: browser UA (from `commonHeaders`) → 200;
  empty/axios UA → 403.
- Yenime / FlikHub: **empty UA** → 200; browser UA → 403.

`stream.ts` therefore sets the UA explicitly per server
(`browserHeaders` / `emptyUaHeaders`) both when fetching the JSON and
in the `headers` handed to Vega for playback.

## Catalog / search / meta / episodes

ArrowTV's own JSON API (from its Next.js client bundles):

- `GET /api/trending` → top-10 array (no paging)
- `GET /api/discover?type=movie|tv&page=n&genre=&year=&country=&provider=&lang=&base=` → `{results, total_pages}` (20/page)
- `GET /api/categories?genre=<tmdbId>&type=movie|tv&page=n` → `{results, total_pages}` (the site's Categories sheet; 19 genre shelves. Note the site's own list uses movie-only IDs for Action/Horror/Sci-Fi and TV-only IDs like 10759/10765 — this provider maps each slug to per-type IDs and serves movies on page 1, TV from page 2)
- `GET /api/search?q=&type=all|movie|tv|person` → un-paged array
- `GET /api/tv-episodes?id=&season=` → `{episodes:[{episode_number,name,still_path,runtime,overview}]}`

Detail pages (`/movie/{id}`, `/tv/{id}`) embed a serialized `t` object
in the RSC flight payload; `meta.ts` extracts title/poster/genres/
imdbId/seasons from it (`shared.ts: extractDetail`) instead of DOM
scraping. Series `linkList` uses an `episodesLink`
(`arrowtv:menu:{id}`); `episodes.ts` reads the season list from the
detail page, then calls `/api/tv-episodes` per season. Stream links are
opaque: `arrowtv:movie:{id}` / `arrowtv:tv:{id}:{season}:{episode}`.

## Files

- `providers/arrowtv/catalog.ts` — 7 home rows (Trending, Popular/New Movies & TV, Anime `lang=ja`, K-Dramas `lang=ko`) + 19 genre shelves
- `providers/arrowtv/posts.ts` — `getPosts` / `getSearchPosts`
- `providers/arrowtv/meta.ts` — `getMeta`
- `providers/arrowtv/episodes.ts` — `getEpisodes`
- `providers/arrowtv/stream.ts` — Jennifer + Zendaya (+ opt-in Anne/Berlin/Sadie)
- `providers/arrowtv/settings.ts` — `enableAnne`, `enableFlikhub`, `includeSubtitles`, `apiBaseUrl`
- `providers/arrowtv/shared.ts` — link parsing, detail-payload extraction

## Tests

- Custom live harness `test-arrowtv-provider.js` (workspace root, not
  committed): catalog rows, genre movie/TV paging, search, meta
  (movie + series), episodes (73 for Game of Thrones), streams
  (Jennifer 2160 + English VTT, Zendaya DASH, download-mode DASH
  exclusion), error paths — **ALL OK**.
- Official harness: `npm test -- arrowtv` → **PASSED 5/5** (catalog,
  posts, meta, episodes, stream). `internetArchive` (4/4) and
  `aniraku` (5/5) re-verified PASSED after this change.

## Known limitations

- Zendaya is DASH (`type: "dash"`) — playable only in DASH-capable
  players; HLS (Jennifer) is the primary path.
- PunkFlix signed HLS URLs expire (~4h per its `expires_in_sec`);
  the provider fetches fresh JSON per playback, so this is transparent.
- Anne/Berlin backends were down at build time; enable them in
  settings only if they recover — FlikHub qualities are probe-verified
  before being returned.
