#!/usr/bin/env bash
set -e
cd "$(dirname "$0")"
[ -d node_modules ] || npm install
node scripts/seed.js
echo "极光数字工作室: http://localhost:${PORT:-3210}"
node server.js
