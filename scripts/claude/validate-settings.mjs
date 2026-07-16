#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const requiredFiles = [".claude/settings.json", ".claude/settings.night.json"];
const optionalFiles = [".claude/settings.local.json"];
const permissionPattern = /^((Agent|Bash|Cd|Edit|ExitPlanMode|Glob|Grep|KillShell|LSP|Monitor|MultiEdit|NotebookEdit|PowerShell|Read|Skill|TaskCreate|TaskGet|TaskList|TaskOutput|TaskStop|TaskUpdate|TodoWrite|ToolSearch|WebFetch|WebSearch|Write)(\([^)]+\))?|mcp__.*)$/;

function fail(message) {
  console.error(`ERROR: ${message}`);
  process.exitCode = 1;
}
function warn(message) {
  console.warn(`WARN: ${message}`);
}
function load(rel) {
  try {
    return JSON.parse(fs.readFileSync(path.join(root, rel), "utf8"));
  } catch (error) {
    fail(`${rel}: ${error.message}`);
    return {};
  }
}
function readAgent(rel) {
  const p = path.join(root, rel);
  if (!fs.existsSync(p)) {
    fail(`${rel} is missing`);
    return null;
  }
  return fs.readFileSync(p, "utf8");
}

const loaded = Object.fromEntries(requiredFiles.map((f) => [f, load(f)]));
for (const f of optionalFiles) {
  if (fs.existsSync(path.join(root, f))) loaded[f] = load(f);
  else console.log(`SKIP: ${f} (optional file not present)`);
}

for (const [file, data] of Object.entries(loaded)) {
  const permissions = data.permissions || {};
  for (const bucket of ["allow", "ask", "deny"]) {
    const rules = permissions[bucket] || [];
    if (new Set(rules).size !== rules.length) fail(`${file}: duplicate ${bucket} rule`);
    for (const rule of rules) {
      if (!permissionPattern.test(rule)) fail(`${file}: invalid permission rule ${rule}`);
    }
  }
}

const project = loaded[".claude/settings.json"];
const allow = project.permissions?.allow || [];
const deny = project.permissions?.deny || [];

if (allow.some((x) => /^Bash\(gh api|^PowerShell\(gh api/.test(x))) fail("raw gh api must not be allowed");
for (const required of [
  "Bash(gh pr merge *)",
  "PowerShell(gh pr merge *)",
  "Bash(git rebase *)",
  "PowerShell(git rebase *)",
  "Bash(git push --force*)",
  "PowerShell(git push --force*)",
  "Read(**/.env)",
]) {
  if (!deny.includes(required)) fail(`missing required deny rule: ${required}`);
}

for (const required of [
  "Bash(scripts/claude/backend-worktree-check.sh *)",
  "Bash(bash scripts/claude/backend-worktree-check.sh *)",
  "PowerShell(scripts/claude/backend-worktree-check.ps1 *)",
  "PowerShell(& scripts/claude/backend-worktree-check.ps1 *)",
  "PowerShell(& .\\scripts\\claude\\backend-worktree-check.ps1 *)",
]) {
  if (!allow.includes(required)) fail(`missing worktree verification allow rule: ${required}`);
}
for (const required of [
  "Bash(node scripts/claude/check-pr-budget.mjs *)",
  "PowerShell(node scripts/claude/check-pr-budget.mjs *)",
  "Bash(node scripts/claude/check-pr-content.mjs *)",
  "PowerShell(node scripts/claude/check-pr-content.mjs *)",
  "Bash(node scripts/claude/get-agent-train-state.mjs *)",
  "PowerShell(node scripts/claude/get-agent-train-state.mjs *)",
  "Bash(node scripts/claude/cleanup-agent-worktrees.mjs *)",
  "PowerShell(node scripts/claude/cleanup-agent-worktrees.mjs *)",
]) {
  if (!allow.includes(required)) fail(`missing PR budget allow rule: ${required}`);
}

if (project.permissions?.disableBypassPermissionsMode !== "disable") fail("bypassPermissions must be disabled");
if (project.permissions?.disableAutoMode === "disable") fail("project settings must not disable auto mode");
if (project.worktree?.baseRef !== "fresh") fail("worktree.baseRef must be fresh so new stacks start from origin/HEAD");
if (project.worktree?.bgIsolation !== "worktree") fail("background isolation must be worktree");
if (!project.hooks?.PreToolUse?.some((group) => group.matcher === "Bash|PowerShell")) fail("Bash|PowerShell PreToolUse guard is missing");

const hookPath = path.join(root, ".claude/hooks/guard-command.mjs");
if (!fs.existsSync(hookPath)) fail("guard-command.mjs is missing");
else if (!/input\?\.cwd/.test(fs.readFileSync(hookPath, "utf8"))) fail("guard-command.mjs must resolve Git state from hook input.cwd");

// Trwałość pracy workera musi być mechanizmem, nie prośbą w prompcie: "commit a
// checkpoint before verifying" żyło w pięciu miejscach czterech plików i nie
// zostało wykonane ani razu (L26-LIFE-01, gałąź na SHA main po całym slice).
if (!project.hooks?.PostToolUse?.some((group) => /Edit/.test(group.matcher || ""))) {
  fail("Edit PostToolUse checkpoint hook is missing; work persistence must not depend on the model obeying a prompt");
}
const checkpointPath = path.join(root, ".claude/hooks/checkpoint-work.mjs");
if (!fs.existsSync(checkpointPath)) fail("checkpoint-work.mjs is missing");
else {
  const checkpoint = fs.readFileSync(checkpointPath, "utf8");
  if (!/claude\\\//.test(checkpoint)) fail("checkpoint-work.mjs must commit only on claude/* branches");
  if (!/process\.exit\(0\)/.test(checkpoint)) fail("checkpoint-work.mjs must never block the worker on failure");
}

for (const file of [
  ".claude/pr-budget.json",
  "scripts/claude/backend-worktree-check.ps1",
  "scripts/claude/backend-worktree-check.sh",
  "scripts/claude/check-pr-budget.mjs",
  "scripts/claude/check-pr-budget.test.mjs",
  "scripts/claude/check-pr-content.mjs",
  "scripts/claude/check-pr-content.test.mjs",
  "scripts/claude/get-agent-train-state.mjs",
  "scripts/claude/get-agent-train-state.test.mjs",
  "scripts/claude/github-retry.mjs",
  "scripts/claude/github-retry.test.mjs",
  "scripts/claude/night-loop.mjs",
  "scripts/claude/night-loop.test.mjs",
  "scripts/claude/night-preflight.ps1",
  "scripts/claude/cleanup-agent-worktrees.mjs",
  "scripts/claude/cleanup-agent-worktrees.test.mjs",
  "scripts/claude/md-frontmatter.mjs",
  "scripts/claude/validate-skills.mjs",
  "scripts/claude/validate-skills.test.mjs",
  "scripts/claude/validate-subagents.mjs",
  "scripts/claude/validate-subagents.test.mjs",
  "scripts/claude/diagnose-playwright-mcp.mjs",
  "scripts/claude/diagnose-playwright-mcp.test.mjs",
  "scripts/claude/dev-env.mjs",
  "scripts/claude/dev-env.test.mjs",
  "scripts/claude/required-checks.mjs",
  "scripts/claude/required-checks.test.mjs",
  "scripts/claude/run-lock.mjs",
  "scripts/claude/run-lock.test.mjs",
  "scripts/claude/night-runs.mjs",
  "scripts/claude/night-runs.test.mjs",
  "scripts/claude/sanitize-secrets.mjs",
  "scripts/claude/sanitize-secrets.test.mjs",
  "scripts/claude/preflight.mjs",
  "scripts/claude/preflight.test.mjs",
  "docs/development/agent-threat-model.md",
  "docs/development/browser-qa.md",
]) {
  if (!fs.existsSync(path.join(root, file))) fail(`${file} is missing`);
}

const prBudget = load(".claude/pr-budget.json");
if (prBudget.limit !== 400) fail("PR budget limit must be 400 lines");
if (prBudget.targetPrsPerSession !== 20) fail("session target must be 20 PRs");
if (prBudget.maxOpenPrs !== 20) fail("autonomous review queue limit must be 20 PRs");
if (prBudget.requireTaskBoundaryStop !== true) fail("normal sessions must stop only at a completed-task boundary");
if (!Array.isArray(prBudget.generatedPaths)) fail("pr-budget generatedPaths must be an explicit array");

const night = loaded[".claude/settings.night.json"];
if (night.agent !== "drively-coordinator") fail("night settings must select drively-coordinator");
if (night.model !== "sonnet") fail("night coordinator session should use sonnet");
if (night.permissions?.disableAutoMode === "disable") fail("night settings must not disable auto mode");
if (night.permissions?.defaultMode === "bypassPermissions") fail("night mode must not use bypassPermissions");
if (night.autoMemoryEnabled !== false) warn("night settings should disable auto memory to avoid unrelated context growth");
if (night.env?.CLAUDE_CODE_AUTO_COMPACT_WINDOW !== "150000") fail("night mode must compact against a 150000-token window");
if (night.env?.BASH_MAX_OUTPUT_LENGTH !== "12000") fail("night mode must cap inline Bash output at 12000 characters");
if (night.env?.CLAUDE_CODE_DISABLE_GIT_INSTRUCTIONS !== "1") fail("night mode must remove duplicate built-in Git instructions");
if (night.env?.CLAUDE_CODE_DISABLE_BUNDLED_SKILLS !== "1") fail("night mode must disable unrelated bundled skills");
for (const [plugin, enabled] of Object.entries(night.enabledPlugins || {})) {
  if (enabled !== false) fail(`night settings must disable plugin ${plugin}`);
}
if (night.disableRemoteControl !== true) fail("night mode must disable remote control; an unattended N3 agent must not expose a remote-execution channel");

const nightAgent = readAgent(".claude/agents/drively-night.md");
if (nightAgent) {
  if (!/^isolation:\s*worktree\s*$/m.test(nightAgent)) fail("drively-night.md must set isolation: worktree");
  if (!/^model:\s*sonnet\s*$/m.test(nightAgent)) fail("drively-night.md should use sonnet");
  const turns = Number(nightAgent.match(/^maxTurns:\s*(\d+)\s*$/m)?.[1] || 0);
  if (turns < 120) fail("drively-night.md maxTurns should be at least 120");
  if (!/Hard limit:\s*400 changed/i.test(nightAgent)) fail("drively-night.md must enforce the 400-line PR cap");
  if (!/do not wait for the parent PR to merge/i.test(nightAgent)) fail("drively-night.md must allow stacked continuation before merge");
  if (!/process substitution/.test(nightAgent)) fail("drively-night.md must forbid process substitution");
  if (!/check-pr-budget\.mjs --base <pr_base>/.test(nightAgent)) fail("drively-night.md must enforce the PR budget mechanically");
  if (!/required-checks\.mjs --base <pr_base>/.test(nightAgent)) fail("drively-night.md must treat required-checks gates as the mandatory minimum");
  if (!/Dowody weryfikacji/.test(nightAgent)) fail("drively-night.md must require Polish verification evidence");
  if (!/Write the complete PR description.*in Polish/is.test(nightAgent)) fail("drively-night.md must require Polish PR descriptions");
  if (!/Never add a `Co-Authored-By` trailer/.test(nightAgent)) fail("drively-night.md must forbid AI co-author trailers");
  if (!/Slice: <n>\/<exact-total>/.test(nightAgent)) fail("drively-night.md must require an exact task slice total");
  if (!/recovery_attempt/.test(nightAgent)) fail("drively-night.md must support continuation recovery");
  if (!/Never remove the current worktree/.test(nightAgent)) fail("drively-night.md must delegate cleanup to the coordinator");
  if (!/pytest test that calls `seed_demo_data` internally uses an isolated test\s+database/is.test(nightAgent)) fail("drively-night.md must allow seed tests without allowing direct seed execution");
  if (!/Backlog-status: complete`, `Next-slice: none`, and `Verification: passed`/.test(nightAgent)) fail("drively-night.md must forbid unverified completion");
}

const coordinator = readAgent(".claude/agents/drively-coordinator.md");
if (coordinator) {
  const toolsLine = coordinator.match(/^tools:\s*(.+)$/m);
  const tools = toolsLine ? toolsLine[1].split(",").map((t) => t.trim()) : [];
  if (tools.includes("Edit") || tools.includes("Write")) fail("coordinator must not have Edit or Write tools");
  if (!tools.includes("Agent(drively-night)")) fail("coordinator must be able to run Agent(drively-night)");
  if (!/^model:\s*sonnet\s*$/m.test(coordinator)) fail("coordinator should use sonnet, not opus");
  if (!/^initialPrompt:\s*.+$/m.test(coordinator)) fail("coordinator must define initialPrompt for promptless night startup");
  if (!/A parent PR\s+awaiting review or merge is never a stop condition/.test(coordinator)) fail("coordinator must continue stacked work before merge");
  if (!/at most 400 changed non-generated lines/i.test(coordinator)) fail("coordinator must enforce the 400-line PR cap");
  if (!/Complete exactly one backlog item/.test(coordinator)) fail("coordinator must complete exactly one task per fresh context");
  if (!/Never\s+select a second task in this conversation/is.test(coordinator)) fail("coordinator must not carry context into another task");
  if (!/Maintain at most 20 open autonomous PRs/.test(coordinator)) fail("coordinator must cap the review queue at 20 PRs");
  if (!/capacity supplied by the outer runner/.test(coordinator)) fail("coordinator must respect the outer-run capacity");
  if (!/get-agent-train-state\.mjs/.test(coordinator)) fail("coordinator must hydrate compact train state mechanically");
  if (!/required-checks\.mjs --task <ID>/.test(coordinator)) fail("coordinator must check task capabilities before selection");
  if (!/Never run a broad `gh pr list` that returns every PR body/.test(coordinator)) fail("coordinator must not load all PR bodies into context");
  if (!/Every Polish PR description/.test(coordinator)) fail("coordinator must require Polish PR descriptions");
  if (!/Never request or add `Co-Authored-By`/.test(coordinator)) fail("coordinator must forbid AI co-author trailers");
  if (!/latest train-tip branch.*every new slice/is.test(coordinator)) fail("coordinator must keep every subsequent PR on the linear train tip");
  if (!/Never create sibling autonomous branches/.test(coordinator)) fail("coordinator must forbid sibling autonomous branches");
  if (!/exactly one continuation worker/.test(coordinator)) fail("coordinator must define one interrupted-worker recovery attempt");
  if (!/structured\s+output fields accurately/is.test(coordinator)) fail("coordinator must emit a compact structured task result");
  if (!/cleanup-agent-worktrees\.mjs --branch <branch>/.test(coordinator)) fail("coordinator must clean each durable worker worktree");
  if ((coordinator.match(/cleanup-agent-worktrees\.mjs --all/g) || []).length < 2) fail("coordinator must clean leftovers at session start and normal stop");
  if (!/Never call `git worktree remove`/.test(coordinator)) fail("coordinator must use only the audited cleanup command");
  if (!/final tip says `complete` \*\*and\*\* verification says `passed`/.test(coordinator)) fail("coordinator must require passed verification before completion");
}

const scout = readAgent(".claude/agents/drively-scout.md");
if (scout && !/^model:\s*sonnet\s*$/m.test(scout)) fail("drively-scout must use Sonnet; context savings must not reduce model quality");

const preflight = readAgent("scripts/claude/night-preflight.ps1");
if (preflight && !/\[int\]\$MaxOpenPrs = 20,/.test(preflight)) fail("night preflight must default to the 20-PR queue cap");
if (preflight && !/check-pr-content\.test\.mjs/.test(preflight)) fail("night preflight must run PR content policy tests");
if (preflight && !/get-agent-train-state\.test\.mjs/.test(preflight)) fail("night preflight must test compact train state");
if (preflight && !/night-loop\.test\.mjs/.test(preflight)) fail("night preflight must test the fresh-context runner");
if (preflight && !/get-agent-train-state\.mjs --require-linear/.test(preflight)) fail("night preflight must reject a non-linear autonomous train");
if (preflight && !/scripts\/claude\/preflight\.mjs/.test(preflight)) fail("night preflight must run the capability-aware environment preflight");
if (preflight && !/minimumClaudeVersion = \[version\]'2\.1\.207'/.test(preflight)) fail("night preflight must enforce structured-output-capable Claude Code");

const nightLoop = readAgent("scripts/claude/night-loop.mjs");
if (nightLoop) {
  if (!/--no-session-persistence/.test(nightLoop)) fail("night loop must discard each completed task context");
  if (!/--json-schema/.test(nightLoop) || !/structured_output/.test(nightLoop)) fail("night loop must use structured coordinator output");
  if (!/newPrNumbers\(beforePrs, afterPrs\)/.test(nightLoop)) fail("night loop must verify created PRs against GitHub");
  if (!/inferCompletedOutcome/.test(nightLoop)) fail("night loop must recover a completed task when structured output is absent");
  if (!/dokładnie jednego pełnego zadania/.test(nightLoop)) fail("night loop prompt must scope one task per context");
  if (!/cleanup-agent-worktrees\.mjs/.test(nightLoop) || !/"--all"/.test(nightLoop)) {
    fail("night loop must delegate cleanup to cleanup-agent-worktrees.mjs --all");
  }
  if (!/cleanupStage\("start"\)/.test(nightLoop) || !/cleanupStage\("session"\)/.test(nightLoop) || !/cleanupStage\("stop"\)/.test(nightLoop)) {
    fail("night loop must clean managed leftovers at start, after each session and before returning");
  }
  if (!/if \(primaryError\) throw primaryError;/.test(nightLoop)) fail("a failed cleanup must not mask the original runner error");
  if (!/acquireLock\(/.test(nightLoop) || !/releaseLock\(/.test(nightLoop)) fail("night loop must hold the single-instance run lock");
  if (!/sanitizeText\(invocation\.stdout/.test(nightLoop)) fail("night loop diagnostics must sanitize raw session output");
}

const cleanup = readAgent("scripts/claude/cleanup-agent-worktrees.mjs");
if (cleanup) {
  if (!/export function managedBranch/.test(cleanup)) fail("cleanup must derive worktree ownership from the branch namespace");
  if (!/report\.foreign\.push/.test(cleanup)) fail("cleanup must report foreign worktrees as skipped instead of failed");
  if (/worktree", "remove".*--force|--force.*worktree", "remove/.test(cleanup)) fail("cleanup must never force-remove a worktree");
}

const runNight = readAgent(".claude/RUN-NIGHT.md");
if (runNight) {
  if (!/obce/i.test(runNight)) fail("RUN-NIGHT.md must document foreign worktree handling");
  if (!/cleanup-agent-worktrees\.mjs --all/.test(runNight)) fail("RUN-NIGHT.md must document the audited cleanup command");
}

const mobileBuildout = readAgent("docs/development/mobile-buildout.md");
if (mobileBuildout) {
  if (/Every commit ends with the trailer/i.test(mobileBuildout) || /\*\*Commit trailer:\*\*/.test(mobileBuildout)) {
    fail("mobile buildout must not require a Co-Authored-By trailer");
  }
  if (!/PR descriptions are in\s+Polish/i.test(mobileBuildout)) fail("mobile buildout must require Polish PR descriptions");
}

// Playwright toolchain: pinned project dependency, project-scoped MCP server,
// gitignored artifacts. No @latest, no npx-resolved floating versions.
const rootPackage = load("package.json");
for (const dependency of ["@playwright/test", "@playwright/mcp", "@axe-core/playwright"]) {
  const version = rootPackage.devDependencies?.[dependency];
  if (!version) fail(`package.json must pin ${dependency} in devDependencies`);
  else if (!/^\d+\.\d+\.\d+$/.test(version)) fail(`${dependency} must use an exact pinned version, found '${version}'`);
}

const mcp = load(".mcp.json");
const playwrightServer = mcp.mcpServers?.playwright;
if (!playwrightServer) fail(".mcp.json must define the playwright MCP server");
else {
  const mcpArgs = playwrightServer.args || [];
  if (playwrightServer.command !== "node" || mcpArgs[0] !== "node_modules/@playwright/mcp/cli.js") {
    fail("playwright MCP must run the lockfile-pinned node_modules/@playwright/mcp/cli.js via node");
  }
  if (JSON.stringify(playwrightServer).includes("@latest")) fail("playwright MCP must not reference @latest");
  for (const flag of ["--isolated", "--headless"]) {
    if (!mcpArgs.includes(flag)) fail(`playwright MCP must run with ${flag}`);
  }
  const originsIndex = mcpArgs.indexOf("--allowed-origins");
  const origins = originsIndex >= 0 ? String(mcpArgs[originsIndex + 1] || "").split(";").filter(Boolean) : [];
  if (!origins.length) fail("playwright MCP must restrict --allowed-origins");
  for (const origin of origins) {
    if (!/^http:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?$/.test(origin)) {
      fail(`playwright MCP allowed origin '${origin}' is not a local host`);
    }
  }
  const outputIndex = mcpArgs.indexOf("--output-dir");
  if (outputIndex < 0 || !String(mcpArgs[outputIndex + 1] || "").replace(/\\/g, "/").startsWith(".claude/runtime/")) {
    fail("playwright MCP --output-dir must live under gitignored .claude/runtime/");
  }
}

const gitignore = readAgent(".gitignore");
if (gitignore && !gitignore.split(/\r?\n/).includes(".claude/runtime/")) {
  fail(".gitignore must ignore .claude/runtime/ so browser artifacts are never committed");
}
if (!fs.existsSync(path.join(root, "playwright.config.ts"))) fail("playwright.config.ts is missing");

if (process.env.ANTHROPIC_API_KEY) {
  warn("ANTHROPIC_API_KEY is set in this shell. Claude Code may use API billing instead of the subscription.");
}

if (!process.exitCode) console.log("Claude night settings policy validation OK");
