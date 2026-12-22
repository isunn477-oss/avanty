#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")" && pwd)"
PARTS="$ROOT/.avanty-overlay"
ARCHIVE="$ROOT/.avanty-overlay.tar.gz"
mkdir -p "$PARTS"

# Preserve the reviewed Laboratory sources before the legacy overlay is extracted.
# The overlay contains an older site snapshot and may replace these working files.
OVERRIDE_DIR="$(mktemp -d "${TMPDIR:-/tmp}/avanty-lab-overrides.XXXXXX")"
for file in experiences/inject.js experiences/av-experiences.js experiences/av-experiences.css experiences/research-desk.js experiences/political-catalog.json experiences/build-theme.js experiences/editorial-theme.css experiences/visual-qa.css experiences/finale-inject.js experiences/editorial-art-direction.js experiences/premium-revolution.css experiences/premium-revolution-postbuild.js experiences/approved-home-postbuild.js experiences/finale.js; do
  mkdir -p "$OVERRIDE_DIR/$(dirname "$file")"
  cp "$ROOT/$file" "$OVERRIDE_DIR/$file"
done
trap 'rm -rf "$OVERRIDE_DIR"' EXIT

cat "$PARTS"/part-* > "$ARCHIVE"
tar -tzf "$ARCHIVE" >/dev/null
tar -xzf "$ARCHIVE" --strip-components=1 -C "$ROOT"

# Reconcile the extracted legacy build with the intentionally retired Observatory.
# The historical assertion required an export button that no longer exists.
AVANTY_ROOT="$ROOT" node <<'NODE'
const fs=require('fs'),path=require('path');
const file=path.join(process.env.AVANTY_ROOT,'build.sh');
let source=fs.readFileSync(file,'utf8');
const marker='Economic Observatory export control missing'¶»§q«^