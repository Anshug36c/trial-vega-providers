# ArrowTV (.st) Provider

Mirror-domain provider for https://arrowtv.st/ (list item #2).

The .st domain serves the same Next.js/TMDB frontend and the same JSON
APIs as arrowtv.net (`/api/discover`, `/api/categories`, `/api/trending`,
`/api/search`, `/api/tv-episodes`, `/api/media-info`), verified live on
2026-12-21. Playback resolves TMDB IDs through the same Cinezo-player
backends as the ArrowTV provider: Jennifer 4K (PunkFlix HLS, browser UA)
and Zendaya (Yenime DASH, empty UA), plus opt-in Anne/Berlin/Sadie.

This provider is a domain clone of `providers/arrowtv` with its own
manifest value (`arrowtvSt`), filter prefix (`/arrowtvst/...`) and
internal link prefix (`arrowtvst:...`) so both domains can be installed
side by side.

Tests: custom live harness `test-arrowtvst-provider.js` ALL OK;
official `npm test -- arrowtvSt` PASSED.
