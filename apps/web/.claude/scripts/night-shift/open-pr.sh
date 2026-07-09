#!/usr/bin/env bash
# Open a PR via the GitHub REST API. NEVER merges.
# Usage: open-pr.sh <owner/repo> <head-branch> <base-branch> <title> <body-file>
set -euo pipefail
if [ "$#" -ne 5 ]; then
  echo "Usage: open-pr.sh <owner/repo> <head-branch> <base-branch> <title> <body-file>" >&2
  exit 1
fi
here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
repo="$1"; head="$2"; base="$3"; title="$4"; body_file="$5"

# Build JSON safely (handles quotes/newlines in the body). Prefer node (always present in this
# project), then the Windows py launcher, then a real python3/python. NOTE: bare python/python3
# on Windows may be the Microsoft Store stub that prints a message and emits no output, so we
# validate the result is non-empty below.
tmp_json="$(mktemp)"
trap 'rm -f "$tmp_json"' EXIT
if command -v node >/dev/null 2>&1; then
  node -e 'const fs=require("fs");const a=process.argv;process.stdout.write(JSON.stringify({title:a[1],head:a[2],base:a[3],body:fs.readFileSync(a[4],"utf8")}))' "$title" "$head" "$base" "$body_file" > "$tmp_json"
elif command -v py >/dev/null 2>&1; then
  py -c 'import json,sys
print(json.dumps({"title":sys.argv[1],"head":sys.argv[2],"base":sys.argv[3],"body":open(sys.argv[4],encoding="utf-8").read()}))' "$title" "$head" "$base" "$body_file" > "$tmp_json"
else
  echo "ERROR: need node or py (or real python) to build JSON" >&2; exit 1
fi
if [ ! -s "$tmp_json" ]; then
  echo "ERROR: JSON builder produced empty output (broken interpreter?)" >&2; exit 1
fi

# Pass the body as a file (@path) so curl reads it verbatim. Passing large JSON as a shell
# argument through the script layers corrupts it (curl then reports "Problems parsing JSON").
bash "$here/gh-api.sh" POST "/repos/${repo}/pulls" "@$tmp_json"
