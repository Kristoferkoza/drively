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
src_local=".claude/settings.local.json"
dst_local="$path/.claude/settings.local.json"
if [[ -f "$src_local" ]]; then
  if [[ ! -f "$dst_local" ]]; then
    mkdir -p "$path/.claude"
    cp "$src_local" "$dst_local" || { echo '.claude/settings.local.json copy failed' >&2; exit 1; }
    echo 'Copied .claude/settings.local.json into the new worktree.'
  fi
else
  echo 'Warning: .claude/settings.local.json not found in source checkout (optional).' >&2
fi
printf 'Worktree: %s\nBranch: %s\n' "$path" "$branch"
printf 'Launch from the worktree with:\nclaude --settings .claude/settings.night.json --agent drively-night %q\n' "$task"
