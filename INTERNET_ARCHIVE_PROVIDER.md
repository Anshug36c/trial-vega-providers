# Internet Archive provider for Vega

A Vega provider backed entirely by the public Internet Archive APIs —
no API key, no scraping of HTML pages, no third-party packages:

| Need       | Endpoint                                              |
|------------|-------------------------------------------------------|
| Home rows  | `GET https://archive.org/advancedsearch.php?...&output=json` |
| Search     | same AdvancedSearch API (`title:(...)`, free-text fallback) |
| Details    | `GET https://archive.org/metadata/{identifier}`       |
| Poster     | `https://archive.org/services/img/{identifier}`       |
| Play/file  | `https://archive.org/download/{identifier}/{file}`    |

Built following the official guide at
<https://vega.8man.in/guide/create-provider> (fork of
`vega-org/providers-template`, provider in `providers/internetArchive/`).

## Provider layout

```
providers/internetArchive/
  catalog.ts    home rows + genres (filters are keys mapped in posts.ts)
  posts.ts      getPosts, getSearchPosts   (AdvancedSearch API)
  meta.ts       getMeta                    (Metadata API -> linkList)
  stream.ts     getStream                  (every quality variant as a Stream)
  settings.ts   getSettingsSchema          (quality, subtitles, base URL…)
  (no episodes.ts — meta.ts already knows every file, so episodes/parts
   are returned statically via directLinks)
manifest.json   registers "internetArchive" (value = folder name)
dist/           built output — commit this, the app fetches it from GitHub
```

### How items become movies/episodes

IA items often contain the same film several times as derivatives
(`Detour.mp4` 480p, `Detour_512kb.mp4` 240p). `meta.ts` groups files by a
normalized name with quality/audio tokens (`720p`, `512kb`, `stereo`, …)
removed, so each group = one title. A single group is a **movie**; several
groups named like `S01E02` / `Episode 3` are a **series**; other multiple
files are listed as **Parts**. Only mp4/webm/m4v are used when present,
then mov → mkv → ogv/mpg → avi/wmv/flv as fallbacks. `stream.ts`
re-derives the group from the file name in the link and returns all its
variants (honouring the *Preferred Quality* / *Allowed Resolutions*
settings and putting the largest file first for downloads), attaching any
`.srt`/`.vtt` subtitle files found on the item.

### Catalog mapping (verified 2026-12-21)

Plain `mediatype:movies` is ~18M mostly uncurated uploads, so every row is
scoped to a curated IA collection:

| Vega row                | AdvancedSearch query                                             | Sort          |
|-------------------------|------------------------------------------------------------------|---------------|
| Featured Movies         | `mediatype:movies AND collection:feature_films`                  | downloads ↓   |
| Most Downloaded         | `mediatype:movies AND collection:moviesandfilms AND NOT title:Publicvideos` | downloads ↓   |
| Animation & Cartoons    | `mediatype:movies AND collection:animationandcartoons`           | downloads ↓   |
| Prelinger Documentaries | `mediatype:movies AND collection:prelinger`                      | downloads ↓   |
| Recently Added          | `mediatype:movies AND collection:feature_films`                  | date ↓        |
| Genres (11 rows)        | `… collection:feature_films AND subject:<genre>`                | downloads ↓   |

There is no IA `documentaries` movie collection (0 items), so
Documentaries uses Prelinger (educational/documentary films) plus a
`subject:documentary` genre row over Prelinger + Feature Films.

## Build & test

```bash
npm install
npm run build          # bundles providers/* into dist/

# End-to-end CLI test (catalog -> posts -> meta -> stream, random picks)
npm test -- internetArchive

# Single-function tests (interactive prompts)
npm run test:provider -- internetArchive getPosts       --rebuild   # filter: /ia/featured
npm run test:provider -- internetArchive getSearchPosts --rebuild   # e.g. chaplin
npm run test:provider -- internetArchive getMeta        --rebuild   # e.g. https://archive.org/details/Detour
npm run test:provider -- internetArchive getStream      --rebuild   # e.g. https://archive.org/download/Detour/Detour.mp4
```

Known-good manual test items: `Detour` (movie + .srt), `Sintel`
(multi-variant movie), `3stooges` (multi-episode item), `his_girl_friday`.

To test inside the app without GitHub, run `npm run auto` (or
`npm run build && npm run dev`) and add the printed dev-server URL
(e.g. `http://192.168.x.x:3001`) as a provider source via
**Settings → Provider Manager → Available Providers → +**.

## Install in Vega (from GitHub)

1. Fork `vega-org/providers-template` on GitHub, ideally named exactly
   **`vega-providers`**, and push this repo's contents to your fork
   (including the built `dist/` and the updated `manifest.json`).
2. In Vega: **Settings → Provider Manager → Available Providers → +**.
3. Enter your GitHub username (if the repo is named `vega-providers`) or
   the full repository URL (`https://github.com/YOUR_USERNAME/REPO`).
4. Install **Internet Archive**, then browse/search/play.

After changing provider code: edit `providers/internetArchive/*.ts`,
bump `version` in `manifest.json`, run `npm run build`, commit `dist/`
+ `manifest.json`, and update/reinstall the provider in the app.

## Settings (Provider Settings in Vega)

* **Preferred Streaming Quality** – auto / 1080p / 720p / 480p / 360p
* **Allowed Video Resolutions** – which quality buckets to offer
  (never reduces an item to zero streams)
* **Attach Subtitles When Available** – attach item `.srt`/`.vtt` files
* **Hide Trailers & Samples** – don't list trailer files as parts
* **Custom Base URL** – override `https://archive.org` if unreachable

## Limitations

* Movies only (`mediatype:movies` + curated collections) — no books,
  audio, images or software from IA.
* IA metadata is community-uploaded and uneven: some items only exist
  as a 240p derivative (height < 270 omits the quality label), some have
  no playable video at all (meta/stream then error clearly instead of
  returning dead links), and very old items may only have `.avi`/`.mkv`.
* Search is title-first (`title:(…)`) with a free-text fallback on
  page 1, which is much cleaner than IA's default relevance ranking.
* Heights reported by IA can be misleading (e.g. a file named `1080p`
  whose actual height is 480) — quality buckets follow the reported
  height, falling back to the file name, then width.
