#!/usr/bin/env bash
# Thin authenticated wrapper around the GitHub REST API for the night-shift agent.
# Token resolution: $GITHUB_TOKEN, else .claude/secrets/github_token (gitignored).
# Usage:
#   gh-api.sh GET  /repos/Kristoferkoza/drively-frontend/pulls
#   gh-api.sh POST /repos/Kristoferkoza/drively-frontend/pulls '{"title":"..."}'
set -euo pipefail

token="${GITHUB_TOKEN:-}"
if [ -z "$token" ]; then
  here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
  secret_file="$here/../../secrets/github_token"   # -> .claude/secrets/github_token
  [ -f "$secret_file" ] && token="$(tr -d ' \t\r\n' < "$secret_file")"
fi
if [ -z "$token" ]; then
  echo "ERROR: no GitHub token (set GITHUB_TOKEN or create .claude/secrets/github_token)" >&2
  exit 1
fi

if [ "$#" -lt 2 ]; then
  echo "Usage: gh-api.sh <METHOD> <path> [json-body]" >&2
  exit 1
fi
method="$1"; path="$2"; body="${3:-}"
api="https://api.github.com${path}"

common=(-sS --fail-with-body
  -H "Authorization: Bearer ${token}"
  -H "Accept: application/vnd.github+json"
  -H "X-GitHub-Api-Version: 2022-11-28")

if [ -n "$body" ]; then
  curl "${common[@]}" -H "Content-Type: application/json" -X "$method" "$api" --data-binary "$body"
else
  curl "${common[@]}" -X "$method" "$api"
fi
