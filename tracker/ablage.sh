#!/usr/bin/env bash
# Holt und sichert den Zweig "daten". Pro Tag bleibt ein Stand erhalten, damit das Repo klein bleibt.
set -euo pipefail
url="https://x-access-token:${GH_TOKEN:-}@github.com/${GITHUB_REPOSITORY:-}.git"; url="${ABLAGE_URL:-$url}"
case "$1" in
holen)
  rc=0; git ls-remote --exit-code --heads "$url" daten >/dev/null || rc=$?
  if [ $rc = 0 ]; then git clone -q --depth 2 --branch daten "$url" daten
  elif [ $rc != 2 ]; then echo "::error::GitHub ist gerade nicht erreichbar."; exit 1 # nie mit leerem Stand weitermachen
  else git init -q -b daten daten; git -C daten remote add origin "$url"; fi
  git -C daten config user.name "Tracker"; git -C daten config user.email "41898282+github-actions[bot]@users.noreply.github.com" ;;
sichern)
  cd daten; git add -A; if git diff --cached --quiet 2>/dev/null; then echo "Nichts Neues."; exit 0; fi
  heute=$(date -u +%F); letzter=$(git log -1 --format=%cd --date=format-local:%F 2>/dev/null || true)
  if [ "$letzter" = "$heute" ]; then git commit -q --amend --reset-author -m "Stand $heute"; else git commit -q -m "Stand $heute"; fi
  for i in 1 2 3 4 5; do git push -q --force origin daten && exit 0; sleep $((i * 4)); done; exit 1 ;;
esac
