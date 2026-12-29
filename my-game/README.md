# Planted, Blood edition
The same game as `../planted`, with its rules written in [Blood](https://github.com/anomalyco/blood) 0.0.26 and compiled to WebAssembly.
- `src/planted.blood` rules, `src/web.blood` what the page calls, `src/planted_tests.blood` tests
- `web/` the playable page. Screens and music are still JavaScript, and it falls back to JavaScript rules if WebAssembly is refused.
- `./build.sh` checks, tests and rebuilds (needs `blood`, clang and wasm-ld)
- `node compare.mjs` races Blood against the same rules in JavaScript

Blood is pre-alpha and breaks compatibility between versions, so keep to 0.0.26 unless you mean to upgrade.
