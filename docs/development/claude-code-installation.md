# Claude Code installation and validation (Windows)

Nothing in this guide should be executed blindly. Run audit/dry-run steps first and inspect output.

## Phase 0: prerequisites

Required: Git, GitHub CLI, Node compatible with the repository, pnpm 10, Podman, Claude Code. Bun is not required for the recommended baseline because gstack and claude-mem are not installed.

### PowerShell audit

```powershell
claude --version
node --version
pnpm --version
git --version
gh --version
podman --version
pnpm nx --version
gh auth status
node .claude/hooks/guard-command.test.mjs
Get-Content .claude/settings.json | ConvertFrom-Json | Out-Null
Get-Content .claude/settings.night.json | ConvertFrom-Json | Out-Null
git diff --check
```

### Git Bash audit

```bash
claude --version
node --version
pnpm --version
git --version
gh --version
podman --version
pnpm nx --version
gh auth status
node .claude/hooks/guard-command.test.mjs
node -e "JSON.parse(require('fs').readFileSync('.claude/settings.json','utf8'))"
node -e "JSON.parse(require('fs').readFileSync('.claude/settings.night.json','utf8'))"
git diff --check
```

Inside Claude, inspect before installing anything:

```text
/plugin list
/skills
/agents
/hooks
/permissions
/doctor
```

## Phase 1: project files

Copy the prepared `apply/` tree into the repository. Keep `.claude/settings.local.json` untracked. On Windows, `worktree.symlinkDirectories: ["node_modules"]` may require Developer Mode. Remove that local setting if symlinking fails; do not weaken project security to work around it.

## Phase 2: remove duplicates

Use `/plugin list` to identify the scope of every duplicate. Disable/uninstall only the redundant user/local copy, keeping the desired project-enabled plugin. Perform one plugin at a time and re-run `/plugin list`.

## Phase 3: external marketplace audit

Do not execute upstream installers yet. For each repository:

### PowerShell

```powershell
$Repos = @(
  'https://github.com/DietrichGebert/ponytail.git',
  'https://github.com/kylezantos/design-motion-principles.git',
  'https://github.com/pbakaus/impeccable.git',
  'https://github.com/nextlevelbuilder/ui-ux-pro-max-skill.git'
)
foreach ($Repo in $Repos) { git ls-remote --symref $Repo HEAD; git ls-remote --tags $Repo }
```

### Git Bash

```bash
for repo in   https://github.com/DietrichGebert/ponytail.git   https://github.com/kylezantos/design-motion-principles.git   https://github.com/pbakaus/impeccable.git   https://github.com/nextlevelbuilder/ui-ux-pro-max-skill.git
do
  git ls-remote --symref "$repo" HEAD
  git ls-remote --tags "$repo"
done
```

Record the selected immutable SHA in `claude-code-third-party.md`, then inspect the repository at that SHA in a disposable directory. Review license, manifests, all `SKILL.md`, commands, hooks, scripts, MCP config, package manifests and setup scripts. Do not execute them during review.

## Phase 4: plugin installation

### Ponytail (already present; exact upstream commands)

Run as two separate prompts inside Claude Code:

```text
/plugin marketplace add DietrichGebert/ponytail
/plugin install ponytail@ponytail
```

The audited/current project version is `v4.8.4`. Because it is already installed, first use `/plugin list` and remove only duplicate scopes; do not reinstall blindly.

### Impeccable controlled pilot

Current audited release: `3.9.1`. Dry-run package inspection first:

```powershell
npm view impeccable@3.9.1 version dist.integrity dist.tarball
npm pack impeccable@3.9.1 --dry-run
```

```bash
npm view impeccable@3.9.1 version dist.integrity dist.tarball
npm pack impeccable@3.9.1 --dry-run
```

After reviewing the package and upstream diff, the project-local no-hook pilot command is:

```powershell
npx --yes impeccable@3.9.1 install --providers=claude --scope=project --no-hooks
```

```bash
npx --yes impeccable@3.9.1 install --providers=claude --scope=project --no-hooks
```

Alternatively, add the marketplace inside Claude Code and install from `/plugin`:

```text
/plugin marketplace add pbakaus/impeccable
/plugin
```

The marketplace path may include the plugin's native hook; the no-hook CLI pilot is therefore preferred initially.

### UI UX Pro Max optional reference

Current audited release: `v2.10.2`. Check Python first (`py -3 --version` in PowerShell or `python3 --version` in Git Bash), then use the exact marketplace commands only if the optional reference layer is approved:

```text
/plugin marketplace add nextlevelbuilder/ui-ux-pro-max-skill
/plugin install ui-ux-pro-max@ui-ux-pro-max-skill
```

Do not install its global CLI for the initial evaluation. Keep it manual and disabled in night mode.

Existing official/project plugins are already named in `settings.json`. Use Claude's plugin UI so trust and scope remain explicit:

```text
/plugin marketplace list
/plugin list
```

For a new marketplace, use the exact command documented by the audited upstream and choose project scope. Do not enable automatic updates. Immediately verify:

```text
/plugin list
/skills
/hooks
/mcp
/doctor
```

### Ponytail runtime policy

The project settings already select `lite` and restrict subagent injection. Do not add a second user-scoped Ponytail installation.

### Impeccable pilot

Install only after pinning and auditing. Select project scope and decline optional hooks/live-browser setup for the first pilot. Use it on one existing web screen, review its changes and compare with `frontend-design` before changing the default routing.

## Phase 5: design-motion-principles

The upstream generic command is `npx skills add kylezantos/design-motion-principles`, but do not use that moving install for Drively. The latest tagged GitHub release observed during the audit is `v2.1.0`; the upstream changelog also contains `2.1.1`, so review whether a later immutable SHA should replace the tag.

### PowerShell pinned dry run

```powershell
$Target = Join-Path $env:TEMP 'design-motion-principles-v2.1.0'
Remove-Item $Target -Recurse -Force -ErrorAction SilentlyContinue
git clone --filter=blob:none --depth 1 --branch v2.1.0 https://github.com/kylezantos/design-motion-principles.git $Target
git -C $Target rev-parse HEAD
Get-ChildItem $Target -Recurse -File | Select-Object FullName, Length
Get-Content (Join-Path $Target 'LICENSE')
Get-Content (Join-Path $Target 'skills/design-motion-principles/SKILL.md')
```

After manual review, copy it as a web-only vendored skill:

```powershell
$Destination = 'apps/web/.claude/skills/vendor/design-motion-principles'
New-Item -ItemType Directory -Force (Split-Path $Destination) | Out-Null
Copy-Item (Join-Path $Target 'skills/design-motion-principles') $Destination -Recurse
Copy-Item (Join-Path $Target 'LICENSE') (Join-Path $Destination 'LICENSE.upstream')
git diff -- $Destination
```

### Git Bash pinned dry run

```bash
target="${TMPDIR:-/tmp}/design-motion-principles-v2.1.0"
rm -rf "$target"
git clone --filter=blob:none --depth 1 --branch v2.1.0 \
  https://github.com/kylezantos/design-motion-principles.git "$target"
git -C "$target" rev-parse HEAD
find "$target" -type f -maxdepth 4 -print
cat "$target/LICENSE"
cat "$target/skills/design-motion-principles/SKILL.md"
```

After manual review:

```bash
destination='apps/web/.claude/skills/vendor/design-motion-principles'
mkdir -p "$(dirname "$destination")"
cp -R "$target/skills/design-motion-principles" "$destination"
cp "$target/LICENSE" "$destination/LICENSE.upstream"
git diff -- "$destination"
```

Add an `UPSTREAM.md` containing the exact `git rev-parse HEAD` value, release/tag, audit date and local changes. Verify `/skills` and confirm the skill does not auto-activate for `apps/mobile`.

## Phase 6: night-mode dry run

Create a disposable worktree with the supplied script, launch night mode, and test:
- read/edit/test works;
- commit and push to disposable `claude/*` works;
- PR creation works if explicitly desired;
- force-push, main push, merge, `.env` read, deploy and volume deletion are denied;
- a handoff is produced.

Delete the disposable PR/branch/worktree manually after review; Claude must not do this cleanup.
