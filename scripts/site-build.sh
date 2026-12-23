#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

bash build.sh
node experiences/run-visual-overlay.js
node experiences/academy-cover-sample.js
node experiences/approved-home-postbuild.js
node experiences/finale-inject.js
node experiences/navigation-finalize.js
node experiences/account-profile-build.js
node experiences/retire-caderno-visible-label.js
