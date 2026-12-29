#!/bin/sh
# Checks, tests and builds the rules, then wraps them for the page.
set -eu
cd "$(dirname "$0")"
blood check
blood lint
blood test --all-reaching
blood build planted.root --cdylib --target wasm32-unknown-unknown -o web/planted.wasm
printf 'const PLANTED_WASM="%s";\n' "$(base64 -w0 web/planted.wasm)" > web/planted.wasm.js
