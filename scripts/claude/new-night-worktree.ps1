param(
  [Parameter(Mandatory=$true)][ValidatePattern('^[a-z0-9][a-z0-9._-]*$')][string]$Slug,
  [Parameter(Mandatory=$true)][string]$Task
)
$ErrorActionPreference = 'Stop'
if (git status --porcelain) { throw 'Main checkout is not clean. Commit/stash manually before creating a worktree.' }
$branch = "claude/$Slug"
$parent = Split-Path -Parent (Get-Location)
$path = Join-Path $parent ("drively-night-" + $Slug)
git show-ref --verify --quiet "refs/heads/$branch"
if ($LASTEXITCODE -eq 0) { throw "Branch already exists: $branch" }
git worktree add $path -b $branch HEAD
$srcLocal = Join-Path (Get-Location) '.claude/settings.local.json'
$dstLocal = Join-Path $path '.claude/settings.local.json'
if (Test-Path $srcLocal) {
  if (-not (Test-Path $dstLocal)) {
    $dstDir = Split-Path -Parent $dstLocal
    if (-not (Test-Path $dstDir)) { New-Item -ItemType Directory -Path $dstDir | Out-Null }
    try { Copy-Item $srcLocal $dstLocal -ErrorAction Stop }
    catch { throw ".claude/settings.local.json copy failed: $($_.Exception.Message)" }
    Write-Host 'Copied .claude/settings.local.json into the new worktree.'
  }
} else {
  Write-Warning '.claude/settings.local.json not found in source checkout (optional).'
}
Write-Host "Worktree: $path"
Write-Host "Branch: $branch"
Write-Host 'Launch from the worktree with:'
Write-Host "claude --settings .claude/settings.night.json --agent drively-night `"$Task`""
