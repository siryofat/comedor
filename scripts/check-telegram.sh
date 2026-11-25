#!/usr/bin/env bash
# Checks the Telegram secrets deployed to Cloudflare by calling the worker's check endpoint.
# Usage: pnpm check:telegram [--send]
# Reads TELEGRAM_BOT_TOKEN from the environment or .dev.vars. CHECK_URL overrides the target.
set -euo pipefail

if [ -z "${TELEGRAM_BOT_TOKEN:-}" ] && [ -f .dev.vars ]; then
  TELEGRAM_BOT_TOKEN=$(grep -E '^TELEGRAM_BOT_TOKEN=' .dev.vars | cut -d= -f2- | tr -d '"')
fi
: "${TELEGRAM_BOT_TOKEN:?Set TELEGRAM_BOT_TOKEN or add it to .dev.vars}"

url="${CHECK_URL:-https://comedor.programandoando.dev}/__check/telegram"
[ "${1:-}" = "--send" ] && url="$url?send=1"

curl -sS --fail-with-body -X POST -H "Authorization: Bearer $TELEGRAM_BOT_TOKEN" "$url"
echo
