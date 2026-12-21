# AniRaku provider for Vega

A Vega anime provider backed by the same public APIs aniraku.tech uses —
AniList GraphQL for metadata and the AniRaku backend for episodes/streams.
No API key required.

| Need          | Endpoint                                                          |
|---------------|-------------------------------------------------------------------|
| Catalog/search| `POST https://graphql.aniraku.tech` (AniList GraphQL mirror, official `graphql.anilist.co` fallback) |
| Details       | same GraphQL endpoint (`Media(id, type: ANIME)`)                  |
| Episodes      | `GET https://api.aniraku.tech/api/v1/anime/{id}/episodes`         |
| Servers       | `GET https://api.aniraku.tech/api/v1/servers?animeId=&episode=&lang=sub\|dub` |
| Stream (fallback) | `POST https://api.aniraku.tech/api/v1/stream {animeId, episode, lang, quality}` |
| Skip times    | `GET https://api.aniskip.com/v2/skip-times/{malId}/{episode}`     |

Source of truth for the client behaviour: the site's own open-source
frontend (`github.com/Aniraku/Aniraku`, `src/hooks/useApi.ts`).

## Provider layout

```
providers/aniraku/
  catalog.ts    Trending / Popular / Top Rated / Top Airing / Recently Aired / Movies + 12 genres
  posts.ts      getPosts, getSearchPosts   (AniList GraphQL Page queries)
  meta.ts       getMeta                    (series -> episodesLink, movies -> directLink)
  episodes.ts   getEpisodes                (backend episode list, TMDB titles/thumbnails)
  stream.ts     getStream                  (every backend server as a Stream + subs + AniSkip)
  settings.ts   Preferred audio (sub/dub), subtitles toggle, skip-times toggle,
                GraphQL endpoint override, API base override
manifest.json   registers "aniraku" alongside "internetArchive"
dist/aniraku/   built output — commit this, the app fetches it from GitHub
```

### How playback works

Episode links encode everything stream resolution needs:
`aniraku:{anilistId}:{episode}:{sub|dub}:{malId}`. `stream.ts` fetches
the server pool (`/servers`, up to ~90s on a cold cache — the provider
allows 90s for this call and falls back to the single-source `/stream`
endpoint if the pool is empty/unavailable). Each server (Anmitsu,
Warabi, Yokan, …) becomes one Vega stream with an `m3u8` link to the
backend's signed `/api/v1/proxy?k=…` playlist, which serves the HLS
master playlist and injects upstream headers itself.

Subtitle formats differ per upstream server (mostly WebVTT, miruro's
are ASS). The provider sniffs each server's first subtitle track and
only attaches tracks Vega can render (VTT/SRT/TTML) — ASS-only sets are
skipped automatically. OP/ED (and Recap) skip intervals are attached
from AniSkip when the title has a MyAnimeList ID.

### Settings

* **Preferred Audio** – Sub or Dub (episode links are generated with
  this; reopen the title after changing it)
* **Attach Subtitles When Available**
* **Add Opening / Ending Skip Times**
* **AniList GraphQL Endpoint Override** – blank = AniRaku mirror +
  official fallback
* **AniRaku API Base URL Override** – blank = `https://api.aniraku.tech`

## Build & test

```bash
npm install
npm run build            # bundles providers/* into dist/ (both providers)

npm test -- aniraku      # end-to-end CLI test (random picks)

npm run test:provider -- aniraku getPosts       --rebuild   # filter: /aniraku/trending
npm run test:provider -- aniraku getSearchPosts --rebuild   # e.g. attack on titan
npm run test:provider -- aniraku getMeta        --rebuild   # e.g. https://www.aniraku.tech/info/21/one-piece
npm run test:provider -- aniraku getEpisodes    --rebuild   # e.g. aniraku:16498:16498
npm run test:provider -- aniraku getStream      --rebuild   # e.g. aniraku:21:1:sub:21
```

Known-good manual test items: `21` One Piece (long series, sub+dub),
`16498` Attack on Titan, `1535` Death Note, `199` Spirited Away (movie).

## Install in Vega

This repo is published as `Anshug36c/trial-vega-providers`. In Vega:
**Settings → Provider Manager → Available Providers → +**, enter the
full repo URL `https://github.com/Anshug36c/trial-vega-providers`,
confirm, and install **AniRaku**.

After changing provider code: bump `version` in `manifest.json`, run
`npm run build`, commit `dist/` + `manifest.json`, push, and
update/reinstall the provider in the app.

## Limitations

* Adult titles are excluded (`isAdult: false` on all catalog/search).
* `/servers` can be slow on a cold cache (the site itself allows ~90s);
  very obscure titles may have no servers for a given episode/language —
  the provider then errors clearly instead of returning dead links.
* Dub availability varies by title/episode; Sub is the default.
* AniSkip intervals are community data matched via MAL ID — usually
  accurate for simulcast/premium TV rips, occasionally off for
  heavily edited versions. Disable in settings if they mislead.
* Metadata mirror (`graphql.aniraku.tech`) is an AniList offline
  database; if a title is missing there the provider falls back to the
  official AniList API automatically.
