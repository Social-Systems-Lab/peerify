#!/bin/bash
# peerify-cron <route> [--dry-run]
#
# Calls one of the app's cron routes on localhost with the Bearer secret. Installed as
# /usr/local/sbin/peerify-cron and started hourly by peerify-cron@<route>.timer (reviews build plan,
# step 10, 2026-12-08). It changes nothing itself: the app does the work and returns counts.
#
#   route        email-reminders | event-review-prompts | audio-cleanup
#   --dry-run    adds ?dryRun=1 (counts only; the route sends and writes nothing)
#
# The app's env file arrives through systemd's LoadCredential= as $CREDENTIALS_DIRECTORY/app.env, so
# this runs as a throwaway user that can't read /srv/peerify/env. Only CRON_SECRET is taken from it.
# The secret goes to curl on stdin, never on a command line (where ps would show it).
# PEERIFY_APP_PORT: 3000 (prod) by default; staging sets 3001 in a drop-in.

set -euo pipefail

fail() {
    echo "peerify-cron: $*" >&2
    exit 1
}

route="${1:-}"
case "$route" in
    email-reminders | event-review-prompts | audio-cleanup) ;;
    *) fail "unknown route '${route}' (expected email-reminders, event-review-prompts or audio-cleanup)" ;;
esac

query=""
case "${2:-}" in
    "") ;;
    --dry-run) query="?dryRun=1" ;;
    *) fail "unknown option '${2}'" ;;
esac

env_file="${CREDENTIALS_DIRECTORY:-/nonexistent}/app.env"
[ -r "$env_file" ] || fail "the app env isn't available (expected LoadCredential=app.env:...)"

# Read CRON_SECRET the way the deploy reads the env file (sourced by bash), in a clean shell.
secret="$(env -i /bin/bash -c 'set -a; . "$1" >/dev/null 2>&1; printf "%s" "${CRON_SECRET:-}"' _ "$env_file")"
[ -n "$secret" ] || fail "CRON_SECRET is not set in the app env"
case "$secret" in
    *[!A-Za-z0-9_-]*) fail "CRON_SECRET has characters other than letters, digits, '-' and '_'" ;;
esac

port="${PEERIFY_APP_PORT:-3000}"
case "$port" in
    '' | *[!0-9]*) fail "PEERIFY_APP_PORT is not a number" ;;
esac
url="http://127.0.0.1:${port}/api/cron/${route}${query}"

echo "peerify-cron: GET /api/cron/${route}${query}"
printf 'header = "Authorization: Bearer %s"\n' "$secret" |
    curl --silent --show-error --fail-with-body --max-time 600 --config - "$url"
echo
