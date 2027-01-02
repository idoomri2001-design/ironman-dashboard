#!/bin/sh
# Stamps a new version into the four files that carry it, so a phone fetches the page and all its scripts together. Run it once before a release.
cd "$(dirname "$0")" || exit 1
old=$(cat version.txt); new=$(TZ=Asia/Jerusalem date +%Y%m%d%H%M)
for f in app.js sw.js index.html version.txt; do sed "s/$old/$new/g" "$f" > "$f.tmp" && cat "$f.tmp" > "$f" && rm "$f.tmp"; done
echo "$old -> $new"
