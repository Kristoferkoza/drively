param(
  [ValidateSet('test-fast', 'test', 'lint', 'format', 'check')]
  [string]$Lane = 'test-fast',

  [Parameter(ValueFromRemainingArguments = $true)]
  [string[]]$ExtraArgs
)

$ErrorActionPreference = 'Stop'

$currentRoot = (git rev-parse --show-toplevel).Trim()
if ($LASTEXITCODE -ne 0 -or -not $currentRoot) {
  throw 'Run this script from a Git checkout or worktree.'
}

$commonDir = (git rev-parse --path-format=absolute --git-common-dir).Trim()
if ($LASTEXITCODE -ne 0 -or -not $commonDir) {
  throw 'Could not resolve the shared Git directory.'
}

$mainRoot = Split-Path -Parent $commonDir
$composeDir = Join-Path $mainRoot 'apps/backend'
$composeFile = Join-Path $composeDir 'docker-compose.yml'
$backendPath = Join-Path $currentRoot 'apps/backend'

if (-not (Test-Path $composeFile)) {
  throw "Compose file not found in the main checkout: $composeFile"
}
if (-not (Test-Path $backendPath)) {
  throw "Backend path not found in the current worktree: $backendPath"
}

# Compose reads the ignored .env from the main checkout, while this variable
# points the bind mount at the branch under test. The model never reads .env.
$env:BACKEND_HOST_PATH = ($backendPath -replace '\\', '/')

function Invoke-BackendCompose([string[]]$CommandArgs) {
  # `Continue` for the native call only, then back. Podman writes a banner to
  # stderr on every invocation ("Executing external compose provider..."), and
  # under `Stop` Windows PowerShell turns any native stderr line into a
  # terminating NativeCommandError before the exit code is ever read. The
  # script then failed on a message, not on a result: every lane died on the
  # first line podman printed, which made this wrapper unusable in exactly the
  # isolated worktree it exists for. The exit code below is the real verdict.
  $previous = $ErrorActionPreference
  $ErrorActionPreference = 'Continue'
  try {
    & podman compose --project-directory $composeDir -f $composeFile @CommandArgs
  }
  finally {
    $ErrorActionPreference = $previous
  }
  if ($LASTEXITCODE -ne 0) {
    throw "Backend verification failed with exit code $LASTEXITCODE."
  }
}

# --deselect, not --ignore: --ignore never collects the file, so a run scoped
# to tests/payments looks complete with no mention of the skip (QA-TESTS-003).
# --deselect still collects it, then reports "N deselected" in the summary.
# The full PostgreSQL line still runs it (apps/backend/CLAUDE.md:18).
$fastPytest = @(
  'run', '--rm', '--no-deps', 'backend',
  'pytest', '--ds=config.test_settings',
  '--deselect=tests/payments/test_refund_concurrency.py'
) + $ExtraArgs

switch ($Lane) {
  'test-fast' { Invoke-BackendCompose $fastPytest }
  'test' { Invoke-BackendCompose (@('run', '--rm', 'backend', 'pytest') + $ExtraArgs) }
  'lint' { Invoke-BackendCompose (@('run', '--rm', '--no-deps', 'backend', 'ruff', 'check', '.') + $ExtraArgs) }
  'format' { Invoke-BackendCompose (@('run', '--rm', '--no-deps', 'backend', 'black', '--check', '.') + $ExtraArgs) }
  'check' {
    Invoke-BackendCompose @('run', '--rm', '--no-deps', 'backend', 'ruff', 'check', '.')
    Invoke-BackendCompose @('run', '--rm', '--no-deps', 'backend', 'black', '--check', '.')
    Invoke-BackendCompose $fastPytest
  }
}
