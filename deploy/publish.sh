#!/usr/bin/env bash
# Puts the built site in the place where nginx serves it:
#
#   publish.sh <dist> <folder of the site>
#
# The folder holds html/, the web root, and assets.txt, the names in html/assets that belong to the release served
# now. A page that is still open asks for its workers by the names of its own release, so the files of a release stay
# in assets/ for two weeks after the next one took its place. The date of such a file is the day it was replaced.
set -euo pipefail

dist=${1:?the built site} site=${2:?the folder of the site}
dist=${dist%/} site=${site%/}
root=$site/html served=$site/assets.txt
days=14

for file in index.html uk/index.html printers/index.json assets; do
  [ -s "$dist/$file" ] || { echo "$dist has no $file, nothing is published" >&2; exit 1; }
done
[ -d "$root" ] || { echo "there is no $root, see deploy/README.md" >&2; exit 1; }

copy() { rsync --recursive --checksum --chmod=D755,F644 "$@"; }

if [ -f "$served" ]; then
  mkdir -p "$root/assets"
  (cd "$root/assets" && xargs -r -d '\n' touch -c -- <"$served")
fi

# the files a page needs are there before the page
copy "$dist/assets/" "$root/assets/"
copy --delete-after --exclude=/assets/ "$dist/" "$root/"

(cd "$dist/assets" && find . -type f -printf '%P\n') >"$served.new"
mv "$served.new" "$served"

find "$root/assets" -type f -mtime "+$((days - 1))" -printf '%P\n' | { grep -vxFf "$served" || true; } |
  while IFS= read -r old; do
    rm -- "$root/assets/$old"
    echo "removed assets/$old"
  done
