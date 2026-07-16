param(
  [int]$MaxOpenPrs = 20,
  [string]$SmokeTest = 'tests/payments/test_money.py',
  [switch]$SkipBackendSmoke
)

$ErrorActionPreference = 'Stop'

function Invoke-Step([string]$Name, [scriptblock]$Action) {
  Write-Host "==> $Name"
  & $Action
  if ($LASTEXITCODE -ne 0) {
    throw "$Name failed with exit code $LASTEXITCODE."
  }
  Write-Host "PASS: $Name"
}

$root = (git rev-parse --show-toplevel).Trim()
if ($LASTEXITCODE -ne 0 -or -not $root) { throw 'Run this script from the repository.' }
Set-Location $root

$status = git status --porcelain
if ($LASTEXITCODE -ne 0) { throw 'Could not read Git status.' }
if ($status) { throw 'Main checkout is dirty. Commit, stash, or discard changes before night mode.' }

Invoke-Step 'fetch origin' { git fetch origin --prune }
$originHead = (git symbolic-ref --short refs/remotes/origin/HEAD).Trim()
if ($LASTEXITCODE -ne 0 -or -not $originHead) { throw 'origin/HEAD is not configured.' }
$currentBranch = (git branch --show-current).Trim()
$defaultBranch = $originHead -replace '^origin/', ''
if ($currentBranch -ne $defaultBranch) {
  throw "Run night mode from the default branch '$defaultBranch', not '$currentBranch'."
}
$divergence = (git rev-list --left-right --count "HEAD...$originHead").Trim() -split '\s+'
if ($LASTEXITCODE -ne 0 -or $divergence.Count -ne 2) { throw 'Could not compare local and remote default branches.' }
$ahead = [int]$divergence[0]
$behind = [int]$divergence[1]
# The runner (not the agent) may fast-forward the default branch. A behind-only main is
# a clean fast-forward that needs no forbidden pull, and every agent stack bases on
# origin/HEAD regardless. Local commits ahead of origin are an ambiguous state a human
# must resolve, so they still block the run.
if ($ahead -ne 0) {
  throw "Local '$defaultBranch' has $ahead commit(s) not on '$originHead'. Resolve them before night mode."
}
if ($behind -ne 0) {
  Invoke-Step "fast-forward $defaultBranch to $originHead" { git merge --ff-only $originHead }
}
Write-Host "PASS: $defaultBranch is clean and synchronized with $originHead"

$apiKeyScopes = @(
  [Environment]::GetEnvironmentVariable('ANTHROPIC_API_KEY', 'Process'),
  [Environment]::GetEnvironmentVariable('ANTHROPIC_API_KEY', 'User'),
  [Environment]::GetEnvironmentVariable('ANTHROPIC_API_KEY', 'Machine')
) | Where-Object { $_ }
if ($apiKeyScopes.Count -gt 0) {
  throw 'ANTHROPIC_API_KEY is configured. Remove it before using subscription-backed night mode.'
}
Write-Host 'PASS: ANTHROPIC_API_KEY is absent'

$minimumClaudeVersion = [version]'2.1.207'
$claudeVersionLines = & claude --version
if ($LASTEXITCODE -ne 0) { throw 'Could not read Claude Code version.' }
$claudeVersionOutput = ($claudeVersionLines | Out-String).Trim()
if ($claudeVersionOutput -notmatch '(\d+\.\d+\.\d+)') {
  throw "Could not parse Claude Code version from: $claudeVersionOutput"
}
$currentClaudeVersion = [version]$Matches[1]
if ($currentClaudeVersion -lt $minimumClaudeVersion) {
  throw "Claude Code $currentClaudeVersion is too old. Run 'claude update'; minimum is $minimumClaudeVersion."
}
Write-Host "PASS: Claude Code $currentClaudeVersion (minimum $minimumClaudeVersion)"

# Zdolność, nie deklaracja. `gh auth status` potrafi zgłosić "The token in keyring
# is invalid" przy w pełni działającym API i blokował wtedy całą noc bez powodu.
# Zapytanie o PR-y poniżej i tak testuje dokładnie tę zdolność, której nocny agent
# potrzebuje, więc osobny krok autoryzacji był zbędny.
Write-Host "==> GitHub capability"
$openJson = gh pr list --state open --limit 100 --json number,headRefName,baseRefName,isDraft,url
if ($LASTEXITCODE -ne 0) { throw 'Could not list open pull requests. Fix authentication: gh auth refresh -h github.com' }
Write-Host 'PASS: GitHub capability'
$autonomousPrs = @($openJson | ConvertFrom-Json | Where-Object { $_.headRefName -like 'claude/*' })
if ($autonomousPrs.Count -gt $MaxOpenPrs) {
  throw "Autonomous review queue has $($autonomousPrs.Count) PRs; limit is $MaxOpenPrs."
}
Write-Host "PASS: autonomous PR queue $($autonomousPrs.Count)/$MaxOpenPrs"

Invoke-Step 'settings policy' { node scripts/claude/validate-settings.mjs }
Invoke-Step 'preflight tests' { node scripts/claude/preflight.test.mjs }
Invoke-Step 'environment and capability preflight' { node scripts/claude/preflight.mjs }
Invoke-Step 'skill validation tests' { node scripts/claude/validate-skills.test.mjs }
Invoke-Step 'skill validation' { node scripts/claude/validate-skills.mjs }
Invoke-Step 'subagent validation tests' { node scripts/claude/validate-subagents.test.mjs }
Invoke-Step 'subagent validation' { node scripts/claude/validate-subagents.mjs }
Invoke-Step 'dev-env tests' { node scripts/claude/dev-env.test.mjs }
Invoke-Step 'required-checks tests' { node scripts/claude/required-checks.test.mjs }
Invoke-Step 'run-lock tests' { node scripts/claude/run-lock.test.mjs }
Invoke-Step 'night-runs tests' { node scripts/claude/night-runs.test.mjs }
Invoke-Step 'secret sanitization tests' { node scripts/claude/sanitize-secrets.test.mjs }
Invoke-Step 'playwright MCP diagnostics tests' { node scripts/claude/diagnose-playwright-mcp.test.mjs }
Invoke-Step 'playwright MCP diagnostics' { node scripts/claude/diagnose-playwright-mcp.mjs }
Invoke-Step 'command guard tests' { node .claude/hooks/guard-command.test.mjs }
Invoke-Step 'PR budget tests' { node scripts/claude/check-pr-budget.test.mjs }
Invoke-Step 'PR content policy tests' { node scripts/claude/check-pr-content.test.mjs }
Invoke-Step 'agent train state tests' { node scripts/claude/get-agent-train-state.test.mjs }
Invoke-Step 'night loop tests' { node scripts/claude/night-loop.test.mjs }
Invoke-Step 'GitHub retry tests' { node scripts/claude/github-retry.test.mjs }
Invoke-Step 'autonomous train is linear' { node scripts/claude/get-agent-train-state.mjs --require-linear }
Invoke-Step 'worktree cleanup tests' { node scripts/claude/cleanup-agent-worktrees.test.mjs }
Invoke-Step 'worktree cleanup dry run' { node scripts/claude/cleanup-agent-worktrees.mjs --all --dry-run --strict }
Invoke-Step 'Podman availability' { podman info }
Invoke-Step 'backend Compose configuration' {
  podman compose --project-directory apps/backend -f apps/backend/docker-compose.yml config --services
}

if (-not $SkipBackendSmoke) {
  Invoke-Step "backend smoke test: $SmokeTest" {
    & scripts/claude/backend-worktree-check.ps1 test-fast $SmokeTest
  }
} else {
  Write-Host 'SKIP: backend smoke test'
}

Write-Host 'Night preflight completed successfully.'
