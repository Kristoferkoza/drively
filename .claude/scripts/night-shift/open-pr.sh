#!/usr/bin/env bash
# Open a PR via the GitHub REST API. NEVER merges.
# Usage: open-pr.sh <owner/repo> <head-branch> <base-branch> <title> <body-file>
set -euo pipefail
here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
repo="$1"; head="$2"; base="$3"; title="$4"; body_file="$5"

# Safe JSON via python (present via the Django backend) — handles quotes/newlines in the body.
body_json="$(python -c 'import json,sys
print(json.dumps({"title":sys.argv[1],"head":sys.argv[2],"base":sys.argv[3],"body":open(sys.argv[4],encoding="utf-8").read()}))' \
  "$title" "$head" "$base" "$body_file")"

"$here/gh-api.sh" POST "/repos/${repo}/pulls" "$body_json"
