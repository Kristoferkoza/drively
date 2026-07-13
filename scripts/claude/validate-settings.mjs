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
  "PowerShell(scripts/claude/backend-worktree-check.ps1 *)",
]) {
  if (!allow.includes(required)) fail(`missing worktree verification allow rule: ${required}`);
}
for (const required of [
  "Bash(node scripts/claude/check-pr-budget.mjs *)",
  "PowerShell(node scripts/claude/check-pr-budget.mjs *)",
  "Bash(node scripts/claude/check-pr-content.mjs *)",
  "PowerShell(node scripts/claude/check-pr-content.mjs *)",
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

for (const file of [
  ".claude/pr-budget.json",
  "scripts/claude/backend-worktree-check.ps1",
  "scripts/claude/backend-worktree-check.sh",
  "scripts/claude/check-pr-budget.mjs",
  "scripts/claude/check-pr-budget.test.mjs",
  "scripts/claude/check-pr-content.mjs",
  "scripts/claude/check-pr-content.test.mjs",
  "scripts/claude/night-preflight.ps1",
  "scripts/claude/cleanup-agent-worktrees.mjs",
  "scripts/claude/cleanup-agent-worktrees.test.mjs",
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
for (const [plugin, enabled] of Object.entries(night.enabledPlugins || {})) {
  if (enabled !== false) fail(`night settings must disable plugin ${plugin}`);
}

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
  if (!/Dowody weryfikacji/.test(nightAgent)) fail("drively-night.md must require Polish verification evidence");
  if (!/Write the complete PR description.*in Polish/is.test(nightAgent)) fail("drively-night.md must require Polish PR descriptions");
  if (!/Never add a `Co-Authored-By` trailer/.test(nightAgent)) fail("drively-night.md must forbid AI co-author trailers");
  if (!/Slice: <n>\/<exact-total>/.test(nightAgent)) fail("drively-night.md must require an exact task slice total");
  if (!/recovery_attempt/.test(nightAgent)) fail("drively-night.md must support continuation recovery");
  if (!/Never remove the current worktree/.test(nightAgent)) fail("drively-night.md must delegate cleanup to the coordinator");
}

const coordinator = readAgent(".claude/agents/drively-coordinator.md");
if (coordinator) {
  const toolsLine = coordinator.match(/^tools:\s*(.+)$/m);
  const tools = toolsLine ? toolsLine[1].split(",").map((t) => t.trim()) : [];
  if (tools.includes("Edit") || tools.includes("Write")) fail("coordinator must not have Edit or Write tools");
  if (!tools.includes("Agent(drively-night)")) fail("coordinator must be able to run Agent(drively-night)");
  if (!/^model:\s*sonnet\s*$/m.test(coordinator)) fail("coordinator should use sonnet, not opus");
  if (!/^initialPrompt:\s*.+$/m.test(coordinator)) fail("coordinator must define initialPrompt for promptless night startup");
  if (!/A parent PR awaiting review or merge is never a stop condition/.test(coordinator)) fail("coordinator must continue stacked work before merge");
  if (!/at most 400 changed non-generated lines/i.test(coordinator)) fail("coordinator must enforce the 400-line PR cap");
  if (!/Maintain at most 20 open autonomous PRs/.test(coordinator)) fail("coordinator must cap the review queue at 20 PRs");
  if (!/Target about 20 new PRs in one coordinator session/.test(coordinator)) fail("coordinator must target about 20 new PRs per session");
  if (!/never voluntarily end a session after an intermediate slice/i.test(coordinator)) fail("coordinator must finish active tasks before a normal stop");
  if (!/reserve both session and open-queue capacity for the full stack/.test(coordinator)) fail("coordinator must reserve capacity for the full task stack");
  if (!/Every PR body must be written in Polish/.test(coordinator)) fail("coordinator must require Polish PR descriptions");
  if (!/Never request or add `Co-Authored-By`/.test(coordinator)) fail("coordinator must forbid AI co-author trailers");
  if (!/latest train-tip branch.*every next PR/is.test(coordinator)) fail("coordinator must keep every subsequent PR on the linear train tip");
  if (!/Never create sibling autonomous branches/.test(coordinator)) fail("coordinator must forbid sibling autonomous branches");
  if (!/exactly one continuation worker/.test(coordinator)) fail("coordinator must define one interrupted-worker recovery attempt");
  if (!/RUN_METRICS/.test(coordinator)) fail("coordinator must emit night-run metrics");
  if (!/cleanup-agent-worktrees\.mjs --branch <branch>/.test(coordinator)) fail("coordinator must clean each durable worker worktree");
  if ((coordinator.match(/cleanup-agent-worktrees\.mjs --all/g) || []).length < 2) fail("coordinator must clean leftovers at session start and normal stop");
  if (!/Never call `git worktree remove`/.test(coordinator)) fail("coordinator must use only the audited cleanup command");
}

const preflight = readAgent("scripts/claude/night-preflight.ps1");
if (preflight && !/\[int\]\$MaxOpenPrs = 20,/.test(preflight)) fail("night preflight must default to the 20-PR queue cap");
if (preflight && !/check-pr-content\.test\.mjs/.test(preflight)) fail("night preflight must run PR content policy tests");

const mobileBuildout = readAgent("docs/development/mobile-buildout.md");
if (mobileBuildout) {
  if (/Every commit ends with the trailer/i.test(mobileBuildout) || /\*\*Commit trailer:\*\*/.test(mobileBuildout)) {
    fail("mobile buildout must not require a Co-Authored-By trailer");
  }
  if (!/PR descriptions are in\s+Polish/i.test(mobileBuildout)) fail("mobile buildout must require Polish PR descriptions");
}

if (process.env.ANTHROPIC_API_KEY) {
  warn("ANTHROPIC_API_KEY is set in this shell. Claude Code may use API billing instead of the subscription.");
}

if (!process.exitCode) console.log("Claude night settings policy validation OK");
