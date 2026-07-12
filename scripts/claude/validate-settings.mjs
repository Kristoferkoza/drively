#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const requiredFiles = [
  ".claude/settings.json",
  ".claude/settings.night.json"
];
const optionalFiles = [
  ".claude/settings.local.json"
];
const permissionPattern = /^((Agent|Bash|Cd|Edit|ExitPlanMode|Glob|Grep|KillShell|LSP|Monitor|MultiEdit|NotebookEdit|PowerShell|Read|Skill|TaskCreate|TaskGet|TaskList|TaskOutput|TaskStop|TaskUpdate|TodoWrite|ToolSearch|WebFetch|WebSearch|Write)(\([^)]+\))?|mcp__.*)$/;

function fail(message) { console.error(`ERROR: ${message}`); process.exitCode = 1; }
function load(rel) {
  try { return JSON.parse(fs.readFileSync(path.join(root, rel), "utf8")); }
  catch (error) { fail(`${rel}: ${error.message}`); return {}; }
}

const loaded = Object.fromEntries(requiredFiles.map(f => [f, load(f)]));
for (const f of optionalFiles) {
  if (fs.existsSync(path.join(root, f))) loaded[f] = load(f);
  else console.log(`SKIP: ${f} (optional file not present)`);
}
for (const [file, data] of Object.entries(loaded)) {
  const permissions = data.permissions || {};
  for (const bucket of ["allow", "ask", "deny"]) {
    const rules = permissions[bucket] || [];
    if (new Set(rules).size !== rules.length) fail(`${file}: duplicate ${bucket} rule`);
    for (const rule of rules) if (!permissionPattern.test(rule)) fail(`${file}: invalid permission rule ${rule}`);
  }
}

const project = loaded[".claude/settings.json"];
const allow = project.permissions?.allow || [];
const deny = project.permissions?.deny || [];
if (allow.some(x => /^Bash\(gh api|^PowerShell\(gh api/.test(x))) fail("raw gh api must not be allowed");
for (const required of [
  "Bash(gh pr merge *)", "PowerShell(gh pr merge *)",
  "Bash(git rebase *)", "PowerShell(git rebase *)",
  "Bash(git push --force*)", "PowerShell(git push --force*)",
  "Read(**/.env)"
]) if (!deny.includes(required)) fail(`missing required deny rule: ${required}`);
if (project.permissions?.disableBypassPermissionsMode !== "disable") fail("bypassPermissions must be disabled");
if (project.permissions?.disableAutoMode === "disable") fail("project settings must not disable auto mode");
if (project.worktree?.bgIsolation !== "worktree") fail("background isolation must be worktree");
if (!project.hooks?.PreToolUse?.some(group => group.matcher === "Bash|PowerShell")) fail("Bash|PowerShell PreToolUse guard is missing");
if (!fs.existsSync(path.join(root, ".claude/hooks/guard-command.mjs"))) fail("guard-command.mjs is missing");

const night = loaded[".claude/settings.night.json"];
if (night.agent !== "drively-night") fail("night settings must select drively-night");
if (night.permissions?.disableAutoMode === "disable") fail("night settings must not disable auto mode");
if (night.permissions?.defaultMode === "bypassPermissions") fail("night mode must not use bypassPermissions");
for (const plugin of [
  "playwright@claude-plugins-official",
  "context7@claude-plugins-official",
  "code-review@claude-plugins-official",
  "code-simplifier@claude-plugins-official"
]) if (night.enabledPlugins?.[plugin] !== false) fail(`night settings must disable ${plugin}`);

function readAgent(rel) {
  const p = path.join(root, rel);
  if (!fs.existsSync(p)) { fail(`${rel} is missing`); return null; }
  return fs.readFileSync(p, "utf8");
}

const nightAgent = readAgent(".claude/agents/drively-night.md");
if (nightAgent) {
  if (!/^isolation:\s*worktree\s*$/m.test(nightAgent)) fail("drively-night.md must set isolation: worktree");
  if (!/process substitution/.test(nightAgent)) fail("drively-night.md must forbid process substitution");
}

const coordinator = readAgent(".claude/agents/drively-coordinator.md");
if (coordinator) {
  const toolsLine = coordinator.match(/^tools:\s*(.+)$/m);
  const tools = toolsLine ? toolsLine[1].split(",").map(t => t.trim()) : [];
  if (tools.includes("Edit") || tools.includes("Write")) fail("coordinator must not have Edit or Write tools");
  if (!tools.includes("Agent(drively-night)")) fail("coordinator must be able to run Agent(drively-night)");
}

if (!process.exitCode) console.log("Claude settings policy validation OK");
