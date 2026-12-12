#!/bin/sh
# Post-deploy health check for the live site.
#
# Usage: sh scripts/health-check.sh [base-url] [expected-version]
#   base-url defaults to $HEALTH_CHECK_BASE_URL or https://www.bitterwater.dev
#   expected-version defaults to $HEALTH_CHECK_EXPECTED_VERSION. When set, the
#   <meta name="version"> served on / must match it exactly (within the same
#   bounded retries). When unset, the served version is only reported.
#
# Asserts:
#   - GET / and GET /gallery/pixelation return HTTP 200
#   - when an expected version is given, / serves that exact version
#   - every /_app/immutable/... asset referenced by either page returns 200
#   - GET /does-not-exist-health-check returns HTTP 404
#
# Transient failures (e.g. edge propagation right after a deploy) are
# retried a bounded number of times before failing. Override with
# HEALTH_CHECK_ATTEMPTS / HEALTH_CHECK_DELAY (seconds).
set -eu

base_url=${1:-${HEALTH_CHECK_BASE_URL:-https://www.bitterwater.dev}}
# Strip trailing slashes so paths below join cleanly.
base_url=$(printf '%s' "$base_url" | sed 's:/*$::')
expected_version=$(printf '%s' "${2:-${HEALTH_CHECK_EXPECTED_VERSION:-}}" | tr -d '[:space:]')
attempts=${HEALTH_CHECK_ATTEMPTS:-5}
delay=${HEALTH_CHECK_DELAY:-5}
# Browser-like UA on every request: Cloudflare bot filtering 403s the default
# curl UA from GitHub-hosted runner IPs (observed run 48730657178).
user_agent='Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36'

command -v curl >/dev/null 2>&1 || {
  echo "::error::health check FAILED: curl is required but not found" >&2
  exit 1
}

tmpdir=$(mktemp -d)
trap 'rm -rf "$tmpdir"' EXIT INT TERM

# check_url <url> <expected-status> <output-file>
check_url() {
  url=$1
  expected=$2
  outfile=$3
  attempt=1
  code=000
  while [ "$attempt" -le "$attempts" ]; do
    code=$(curl -sS --max-time 30 -A "$user_agent" -o "$outfile" -w '%{http_code}' "$url" \
      2>"$tmpdir/curl.err" || true)
    [ -n "$code" ] || code=000
    if [ "$code" = "$expected" ]; then
      return 0
    fi
    if [ "$attempt" -lt "$attempts" ]; then
      echo "health check: GET $url returned HTTP $code (expected $expected); retry $attempt/$attempts in ${delay}s" >&2
      sleep "$delay"
    fi
    attempt=$((attempt + 1))
  done
  echo "::error::health check FAILED: GET $url expected HTTP $expected, got HTTP $code after $attempts attempt(s)" >&2
  if [ -s "$tmpdir/curl.err" ]; then
    cat "$tmpdir/curl.err" >&2
  fi
  return 1
}

fail() {
  echo "::error::health check FAILED: $1" >&2
  exit 1
}

# extract_version <file> — print the <meta name="version"> content, or nothing when absent.
extract_version() {
  tag=$(grep -o '<meta [^>]*name="version"[^>]*>' "$1" | head -n 1 || true)
  [ -n "$tag" ] || return 0
  printf '%s' "$tag" | sed -n 's/.*content="\([^"]*\)".*/\1/p'
}

check_url "$base_url/" 200 "$tmpdir/home.html" || exit 1

served_version=$(extract_version "$tmpdir/home.html")
if [ -n "$expected_version" ]; then
  v_attempt=1
  while [ "$served_version" != "$expected_version" ]; do
    if [ "$v_attempt" -ge "$attempts" ]; then
      fail "version mismatch: GET $base_url/ served version '${served_version:-(absent)}', expected '$expected_version'"
    fi
    echo "health check: GET $base_url/ served version '${served_version:-(absent)}' != expected '$expected_version'; retry $v_attempt/$attempts in ${delay}s" >&2
    sleep "$delay"
    check_url "$base_url/" 200 "$tmpdir/home.html" || exit 1
    served_version=$(extract_version "$tmpdir/home.html")
    v_attempt=$((v_attempt + 1))
  done
fi

check_url "$base_url/gallery/pixelation" 200 "$tmpdir/deep.html" || exit 1

# HTML pages reference assets as ./_app/... (relative) or /_app/...; normalize both
# to the absolute /_app/... paths used to fetch them.
grep -h -E -o '(\./|/)_app/immutable/[^"[:space:]]+' \
  "$tmpdir/home.html" "$tmpdir/deep.html" \
  | sed 's|^\./|/|' \
  | sort -u > "$tmpdir/assets.txt" || fail "could not extract immutable assets from $base_url"

asset_count=$(wc -l < "$tmpdir/assets.txt" | tr -d ' ')
[ "$asset_count" -gt 0 ] || fail "no /_app/immutable/ assets referenced by $base_url/ or $base_url/gallery/pixelation"

checked=0
while IFS= read -r asset; do
  check_url "$base_url$asset" 200 /dev/null || fail "immutable asset $base_url$asset did not return HTTP 200"
  checked=$((checked + 1))
done < "$tmpdir/assets.txt"

check_url "$base_url/does-not-exist-health-check" 404 /dev/null \
  || fail "unknown path $base_url/does-not-exist-health-check did not return HTTP 404"

echo "health check: PASS base=$base_url pages=2/2 assets=$checked/$checked unknown-path=404 version=${served_version:-none}"
