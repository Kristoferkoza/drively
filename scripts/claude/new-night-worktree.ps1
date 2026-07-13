param(
  [Parameter(Mandatory=$true)]
  [ValidatePattern('^[a-z0-9][a-z0-9._/-]*$')]
  [string]$Slug,

  [Parameter(Mandatory=$true)]
  [string]$Task,

  [string]$BaseRef = 'origin/HEAD'
)

$ErrorActionPreference = 'Stop'
if (git status --porcelain) {
  throw 'Main checkout is not clean. Commit/stash manually before creating a worktree.'
}

git fetch origin
if ($LASTEXITCODE -ne 0) { throw 'git fetch origin failed.' }

$branch = "claude/$Slug"
$parent = Split-Path -Parent (Get-Location)
$path = Join-Path $parent ("drively-night-" + ($Slug -replace '/', '-'))

git show-ref --verify --quiet "refs/heads/$branch"
if ($LASTEXITCODE -eq 0) { throw "Branch already exists: $branch" }

git worktree add $path -b $branch $BaseRef
if ($LASTEXITCODE -ne 0) { throw 'git worktree add failed.' }

Write-Host "Worktree: $path"
Write-Host "Branch: $branch"
Write-Host "Base: $BaseRef"
Write-Host 'Machine-local .claude/settings.local.json was not copied into the worktree.'
Write-Host 'Launch from the worktree with:'
Write-Host "claude --settings .claude/settings.night.json --agent drively-night `"$Task`""
