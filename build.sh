#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
export PATH="$PATH:$HOME/.blood/bin"
flags=()
if ! command -v wasm-ld >/dev/null && [[ -z "${BLOOD_WASM_LD:-}" ]]; then
    export TIDE_LLD9="$HOME/android-sdk/build-tools/34.0.0/lld"
    if [[ -x "$TIDE_LLD9" ]] && "$TIDE_LLD9" -flavor wasm --version | grep -q '^LLD 9\.'; then
        echo 'Using Android SDK LLD 9 compatibility mode'
        export BLOOD_WASM_LD="$PWD/tools/wasm-ld9"
        flags+=(--dev)
    fi
fi
(
    cd engine
    blood check
    blood test
    blood build "${flags[@]}" --emit cdylib --target wasm32-unknown-unknown -o ../game.wasm
)
python3 bundle.py
if command -v node >/dev/null; then
    node tests/game.mjs
fi
