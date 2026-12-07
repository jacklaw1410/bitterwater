#!/usr/bin/env sh
# Run the snapshot image with host bind mounts.
# Usage: sh scripts/run-e2e-docker.sh [playwright args]
set -eu

root=$(CDPATH= cd "$(dirname "$0")/.." && pwd)
mkdir -p "$root/test-results"

exec docker run --rm --init --ipc=host --platform linux/amd64 \
  --volume "$root/e2e:/app/e2e" \
  --volume "$root/test-results:/app/test-results" \
  bitterwater-e2e "$@"
