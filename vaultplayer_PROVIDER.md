# VaultPlayer Provider

Provider for https://vaultplayer.co.uk/ (list item #108).
Verified live 2026-12-21.

## Catalog / search / meta / episodes

VaultPlayer is a custom-JS site whose TMDB
metadata is proxied via
`vaultplayer.co.uk/tmdb_proxy.php?path=<urlencoded
TMDB path+query>` (verified live as a full TMDB
passthrough: trending, discover with_genres/sort,
search/multi, detail incl. external_ids endpoints,
season). The proxy injects its own key; no client
key is sent.

Shelves use the proxy's real sorts (8 shelves +
19 genre shelves; page 1 movies, page 2+ TV,
daily-broadcast genres filtered on TV). Post
links `/movie/{id}`, `/tv/{id}`; stream links
`vaultplayer:movie:{id}`,
`vaultplayer:tv:{id}:{season}:{episode}`,
`vaultplayer:menu:{id}`.

## Streams

Own playback resolves streams server-side
(`/resolve_stream.php`, native HLS player) — no
static m3u8 driven. Playback resolves by TMDB id,
in order:

1. CinePro (farm backend, verified live):
   `GET https://www.chillflix.pw/api/cinepro/sources?type=&tmdbId=[&season=&episode=]`
   signed proxy HLS; cold-title retries.
2. Jennifer (PunkFlix signed HLS) and Zendaya (Yenime
   DASH, skipped for downloads) — shared Cinezo-family
   fallbacks; both 403 from the sandbox IP (known ban),
   CinePro is the verified path.

Settings: `includeSubtitles=true`, `siteBaseUrl=""`,
`apiBaseUrl=""` (`https://vaultplayer.co.uk/tmdb_proxy.php`),
`playerBaseUrl=""` (cinepro
`https://www.chillflix.pw`).

Tests: custom live harness `test-vaultplayer-provider.js` —
ALL OK. Official `npm test -- vaultplayer`: PASSED 4/0
(episodes step skipped on random movie; harness
covers episodes).
