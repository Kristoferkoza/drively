#!/usr/bin/env bash
set -euo pipefail
for cmd in claude node pnpm git gh podman; do
  command -v "$cmd" >/dev/null || { echo "Missing command: $cmd" >&2; exit 1; }
  "$cmd" --version
done
node -e "JSON.parse(require('fs').readFileSync('.claude/settings.json','utf8'))"
node -e "JSON.parse(require('fs').readFileSync('.claude/settings.night.json','utf8'))"
node .claude/hooks/guard-command.test.mjs
node scripts/claude/get-agent-train-state.test.mjs
node scripts/claude/night-loop.test.mjs
node scripts/claude/github-retry.test.mjs
node scripts/claude/cleanup-agent-worktrees.test.mjs
node scripts/claude/validate-settings.mjs
git diff --check
printf '%s\n' 'Run in Claude: /plugin list, /skills, /agents, /hooks, /permissions, /doctor'
