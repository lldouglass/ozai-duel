#!/bin/sh
cd "$(dirname "$0")" || exit 1
PATH="$PATH:/usr/local/bin:/opt/homebrew/bin"
if ! command -v node >/dev/null 2>&1; then
  printf '%s\n' 'Install Node.js LTS from https://nodejs.org/ and open Play.command again.' 'Press Return to close.'
  read -r input
  exit 1
fi
exec node play.cjs
