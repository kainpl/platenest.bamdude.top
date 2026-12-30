#!/usr/bin/env bash
# Asks the web server of this computer, past Cloudflare, whether it serves the release that has just been published:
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
/ index.html no-cache
/uk/ uk/index.html no-cache
/printers/index.json printers/index.json application/json
/$(cd "$dist" && ls assets/layout.worker-*.js) $(cd "$dist" && ls assets/layout.worker-*.js) immutable
/$(cd "$dist" && ls assets/*.wasm) $(cd "$dist" && ls assets/*.wasm) application/wasm
LIST

[ "$(ask /no-such-page)" = 404 ] || fail "an unknown address is not a 404"
echo "$host serves this release"
