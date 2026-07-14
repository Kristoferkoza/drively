$ErrorActionPreference = 'Stop'
$required = @('claude','node','pnpm','git','gh','podman')
foreach ($cmd in $required) {
  if (-not (Get-Command $cmd -ErrorAction SilentlyContinue)) { throw "Missing command: $cmd" }
  & $cmd --version
}
Get-Content .claude/settings.json | ConvertFrom-Json | Out-Null
Get-Content .claude/settings.night.json | ConvertFrom-Json | Out-Null
node .claude/hooks/guard-command.test.mjs
node scripts/claude/get-agent-train-state.test.mjs
node scripts/claude/night-loop.test.mjs
node scripts/claude/github-retry.test.mjs
node scripts/claude/cleanup-agent-worktrees.test.mjs
node scripts/claude/validate-settings.mjs
git diff --check
Write-Host 'Run in Claude: /plugin list, /skills, /agents, /hooks, /permissions, /doctor'
