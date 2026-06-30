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

# Safe JSON via python (handles quotes/newlines in the body). Prefer python3, fall back to python.
PY="$(command -v python3 || command -v python || true)"
[ -z "$PY" ] && { echo "ERROR: python3/python not found (needed for JSON encoding)" >&2; exit 1; }
body_json="$("$PY" -c 'import json,sys
print(json.dumps({"title":sys.argv[1],"head":sys.argv[2],"base":sys.argv[3],"body":open(sys.argv[4],encoding="utf-8").read()}))' \
  "$title" "$head" "$base" "$body_file")"

bash "$here/gh-api.sh" POST "/repos/${repo}/pulls" "$body_json"
