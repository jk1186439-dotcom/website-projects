#!/bin/bash
cd "$(dirname "$0")"
[ -d node_modules ] || npm install
[ -d client/dist ] || npm run build
PORT=${PORT:-4178} node server/index.js
