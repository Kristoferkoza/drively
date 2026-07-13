#!/usr/bin/env bash
set -euo pipefail

slug="${1:?usage: new-night-worktree.sh <slug> <task> [base-ref]}"
task="${2:?usage: new-night-worktree.sh <slug> <task> [base-ref]}"
base_ref="${3:-origin/HEAD}"

[[ "$slug" =~ ^[a-z0-9][a-z0-9._/-]*$ ]] || { echo 'Invalid slug' >&2; exit 1; }
[[ -z "$(git status --porcelain)" ]] || { echo 'Main checkout is not clean. Commit/stash manually first.' >&2; exit 1; }

git fetch origin
branch="claude/$slug"
path="../drively-night-${slug//\//-}"

git show-ref --verify --quiet "refs/heads/$branch" && { echo "Branch exists: $branch" >&2; exit 1; }
git worktree add "$path" -b "$branch" "$base_ref"

printf 'Worktree: %s\nBranch: %s\nBase: %s\n' "$path" "$branch" "$base_ref"
echo 'Machine-local .claude/settings.local.json was not copied into the worktree.'
printf 'Launch from the worktree with:\nclaude --settings .claude/settings.night.json --agent drively-night %q\n' "$task"
