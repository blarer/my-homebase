#!/usr/bin/env bash
# Builds field/ into the WebAssembly module that the page loads, and records where it came from.
# Nix gives the pinned compiler. The result is committed, so that the page builds without Nix.
set -euo pipefail
cd "$(dirname "$0")/.."
out=$(nix build ./field --no-link --print-out-paths --print-build-logs)
install -m 644 "$out/lib/veins.wasm" src/field/field.wasm

blood=$(sed -n 's/^ *toolchain: "\(.*\)"$/\1/p' field/package.blood)
sha256=$(node -p 'crypto.createHash("sha256").update(fs.readFileSync("src/field/field.wasm")).digest("hex")')
cat >src/field/field.wasm.json <<EOF
{
  "sha256": "$sha256",
  "blood": "$blood",
  "source": "field/",
  "build": "npm run field"
}
EOF
