#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")" && pwd)"
PARTS="$ROOT/.avanty-overlay"
ARCHIVE="$ROOT/.avanty-overlay.tar.gz"
mkdir -p "$PARTS"
cat "$PARTS"/part-* > "$ARCHIVE"
tar -tzf "$ARCHIVE" >/dev/null
tar -xzf "$ARCHIVE" --strip-components=1 -C "$ROOT"
exec bash "$ROOT/build.sh" "$@"
