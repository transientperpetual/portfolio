#!/usr/bin/env bash
# Run against a dedicated Next production build. No live API credentials.
set -euo pipefail
cd "$(dirname "$0")/.."
export NOTION_TOKEN=fixture NOTION_PROJECTS_DB_ID=browser-preview
port=35431
base="http://127.0.0.1:$port"
node --require ./docs/phase-2-4/fixture.cjs node_modules/.bin/next start -H 127.0.0.1 -p "$port" &
server=$!
trap 'kill "$server" 2>/dev/null || true' EXIT
curl --fail --retry 10 --retry-connrefused --retry-delay 1 --silent --show-error --output /dev/null "$base/"
kill -0 "$server"

node docs/phase-1-5/check-thumbnails.cjs "$base"
node docs/phase-2-1/check-grid.cjs "$base"
node docs/phase-2-3/check-stack.cjs "$base"
node docs/phase-2-4/check-article.cjs "$base"
node docs/phase-2-5/check-motion.cjs "$base"
node docs/phase-8/measure.cjs "$base" /work/raspberry-pi-cooling-case
