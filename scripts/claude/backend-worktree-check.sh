#!/usr/bin/env bash
set -euo pipefail

lane="${1:-test-fast}"
if [[ $# -gt 0 ]]; then shift; fi

case "$lane" in
  test-fast|test|lint|format|check) ;;
  *)
    echo "usage: $0 [test-fast|test|lint|format|check] [extra arguments...]" >&2
    exit 2
    ;;
esac

current_root="$(git rev-parse --show-toplevel)"
common_dir="$(git rev-parse --path-format=absolute --git-common-dir)"
main_root="$(dirname "$common_dir")"
compose_dir="$main_root/apps/backend"
compose_file="$compose_dir/docker-compose.yml"
backend_path="$current_root/apps/backend"

[[ -f "$compose_file" ]] || { echo "Compose file not found: $compose_file" >&2; exit 1; }
[[ -d "$backend_path" ]] || { echo "Backend path not found: $backend_path" >&2; exit 1; }

# Use the main checkout's ignored .env, but mount code from the current branch.
export BACKEND_HOST_PATH="$backend_path"
compose=(podman compose --project-directory "$compose_dir" -f "$compose_file")
# The PostgreSQL row-lock concurrency test needs the full line (apps/backend/CLAUDE.md:18).
# --deselect, not --ignore: --ignore never collects the file, so a run scoped to
# tests/payments looks complete with no mention of the skip (QA-TESTS-003).
# --deselect still collects it, then reports "N deselected" in the summary.
fast=(run --rm --no-deps backend pytest --ds=config.test_settings --deselect=tests/payments/test_refund_concurrency.py)

case "$lane" in
  test-fast) "${compose[@]}" "${fast[@]}" "$@" ;;
  test) "${compose[@]}" run --rm backend pytest "$@" ;;
  lint) "${compose[@]}" run --rm --no-deps backend ruff check . "$@" ;;
  format) "${compose[@]}" run --rm --no-deps backend black --check . "$@" ;;
  check)
    "${compose[@]}" run --rm --no-deps backend ruff check .
    "${compose[@]}" run --rm --no-deps backend black --check .
    "${compose[@]}" "${fast[@]}"
    ;;
esac
