#!/usr/bin/env bash
# Asks the web server of this computer whether it serves the release that has just been published, and then Cloudflare
# whether it hands the pages on as they are:
#
#   check.sh <dist>
set -euo pipefail

dist=${1:?the built site}
host=platenest.bamdude.top
here=$(dirname "$0")
got=$(mktemp -d)
trap 'rm -rf "$got"' EXIT

ask() { curl -sS --max-time 20 --resolve "$host:443:127.0.0.1" -D "$got/headers" -o "$got/body" -w '%{http_code}' "https://$host$1"; }
fail() { echo "$1" >&2; exit 1; }
sent() { grep -qiF -- "$1" < <(tr -d '\r' <"$got/headers"); }

# address, file, what its headers have to say
while read -r address file wanted; do
  [ "$(ask "$address")" = 200 ] || fail "$address is not served"
  cmp -s "$got/body" "$dist/$file" || fail "$address is not the file that was published"
  sent "$wanted" || fail "$address has no $wanted"
  while IFS= read -r header; do
    sent "$header" || fail "$address has no $header - is deploy/nginx.conf on the server the one from here?"
  done < <(sed -nE 's/^ *"([^"]+)": "(.*)",?$/\1: \2/p' "$here/headers.json")
done <<LIST
/ index.html no-transform
/uk/ uk/index.html no-transform
/printers/index.json printers/index.json application/json
/$(cd "$dist" && ls assets/layout.worker-*.js) $(cd "$dist" && ls assets/layout.worker-*.js) immutable
/$(cd "$dist" && ls assets/*.wasm) $(cd "$dist" && ls assets/*.wasm) application/wasm
LIST

[ "$(ask /no-such-page)" = 404 ] || fail "an unknown address is not a 404"

# as a browser asks: a program gets the page without what Cloudflare writes into it
agent='Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36'
for page in / /uk/; do
  curl -sS --fail --compressed --max-time 20 --retry 3 -A "$agent" -H 'Accept: text/html' -o "$got/body" "https://$host$page"
  cmp -s "$got/body" "$dist${page}index.html" || fail "$page comes out of Cloudflare changed"
done
echo "$host serves this release"
