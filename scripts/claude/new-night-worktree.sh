#!/usr/bin/env bash
set -euo pipefail
slug="${1:?usage: new-night-worktree.sh <slug> <task>}"
task="${2:?usage: new-night-worktree.sh <slug> <task>}"
[[ "$slug" =~ ^[a-z0-9][a-z0-9._-]*$ ]] || { echo 'Invalid slug' >&2; exit 1; }
[[ -z "$(git status --porcelain)" ]] || { echo 'Main checkout is not clean. Commit/stash manually first.' >&2; exit 1; }
branch="claude/$slug"
path="../drively-night-$slug"
git show-ref --verify --quiet "refs/heads/$branch" && { echo "Branch exists: $branch" >&2; exit 1; }
git worktree add "$path" -b "$branch" HEAD
printf 'Worktree: %s\nBranch: %s\n' "$path" "$branch"
printf 'Launch from the worktree with:\nclaude --settings .claude/settings.night.json --agent drively-night %q\n' "$task"
