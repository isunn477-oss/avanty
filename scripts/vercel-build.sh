#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

node scripts/format-snapshot.mjs --write
npm run verify
npm run build:site
node scripts/format-snapshot.mjs --snapshot
