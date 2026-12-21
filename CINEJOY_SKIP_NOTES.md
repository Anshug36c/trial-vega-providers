# Cinejoy (cinejoy.pk) — SKIPPED, no provider

Recon 2026-12-21 (list item #5). Verdict: not buildable as a Vega
provider without fully reverse-engineering a hardened obfuscator.

Findings:
- SvelteKit SPA: every route (/, /movies, /series, /movie/{slug},
  /series/{slug}, /watch/movie/{id}, /watch/tv/{id}/{s}/{e},
  /__data.json, /api/*) returns the identical 5,774-byte HTML shell.
  No SSR, no __data.json payloads.
- Frontend JS is javascript-obfuscator output: hex/RC4 string arrays
  (base64 -> RC4, ~20 decoder tables across chunks), per-module
  rotation checksums (parseInt arithmetic === target), anti-tamper
  string matching. Literal strings are essentially absent.
- Deobfuscation effort (all 159 chunks downloaded): only
  /api/follows and relative /votes/{movie,tv}/... (authenticated
  user-vote features, VITE_API_URL is empty) ever decoded to
  plaintext paths. No catalog/discover/search/detail/stream
  endpoint, host, or TMDB key surfaced. All guessed /api/* paths
  return the HTML shell (same-origin SPA fallback).
- Rendered pages (browser) show normal TMDB-driven content
  (/movie/{id}-{slug}-{year}, /series/{id}-{slug}-{year}, posters
  from image.tmdb.org), but the data layer behind them is entirely
  inside the obfuscated bundles and was not recoverable in
  available effort. api./backend./stream.cinejoy.pk are wildcard
  DNS to the same host (186.2.163.58) serving the same shell.

Icon (if ever revisited): https://cinejoy.pk/favicon.svg (200).

Skipped per list procedure; continue with next item.
