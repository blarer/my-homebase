#!/usr/bin/env bash
# Builds field/ into the WebAssembly module that the page loads. Nix gives the pinned compiler.
set -euo pipefail
cd "$(dirname "$0")/.."
out=$(nix build ./field --no-link --print-out-paths --print-build-logs)
install -m 644 "$out/lib/veins.wasm" src/field/field.wasm
