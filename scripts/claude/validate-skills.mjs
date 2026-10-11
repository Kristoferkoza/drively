#!/usr/bin/env node
// Deterministic validator for repository-owned (drively-*) Claude Code skills.
// Third-party skills that live in the same directories are reported as skipped;
// their layout is not ours to police.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseFrontmatter, splitCommaList } from "./md-frontmatter.mjs";

const SKILL_ROOTS = [".claude/skills", "apps/web/.claude/skills", "apps/mobile/.claude/skills"];
const NAME_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const TOOL_PATTERN = /^(?:(?:Agent|AskUserQuestion|Bash|Edit|EnterWorktree|ExitWorktree|Glob|Grep|LSP|Monitor|NotebookEdit|PowerShell|Read|ScheduleWakeup|SendMessage|Skill|TaskStop|ToolSearch|WebFetch|WebSearch|Workflow|Write)(?:\([^)]+\))?|mcp__[A-Za-z0-9_*-]+)$/;
// The frontmatter Claude Code reads (code.claude.com/docs/en/skills); a typo such as
// `allowed_tools` is otherwise ignored without a word.
const KNOWN_KEYS = new Set([
  "name", "description", "when_to_use", "argument-hint", "arguments", "disable-model-invocation", "user-invocable",
  "allowed-tools", "disallowed-tools", "model", "effort", "context", "agent", "background", "hooks", "paths", "shell",
  "metadata", "license", "compatibility",
]);
// The loops and the skills they call: disable-model-invocation would stop /loop and the
// Skill tool from running them, which ends the unattended session on its first turn.
const LOOP_SKILLS = new Set(["drively-next-slice", "drively-analysis-turn", "drively-plan-ahead", "drively-ship-slice", "drively-test-and-verify"]);
const MAX_SKILL_LINES = 200;
const MAX_VENDORED_SKILL_LINES = 500;
const MAX_REFERENCE_LINES = 300;
const MAX_DESCRIPTION_LENGTH = 1024;
const MIN_DESCRIPTION_LENGTH = 40;
const ALLOWED_SUBDIRECTORIES = new Set(["references", "scripts", "assets"]);
const OVERLAP_LIMIT = 0.7;

export function descriptionTokens(description) {
  return new Set(
    String(description)
      .toLowerCase()
      .split(/[^a-z0-9ąćęłńóśźż]+/)
      .filter((token) => token.length >= 4),
  );
}

export function descriptionOverlap(a, b) {
  const tokensA = descriptionTokens(a);
  const tokensB = descriptionTokens(b);
  if (!tokensA.size || !tokensB.size) return 0;
  let shared = 0;
  for (const token of tokensA) if (tokensB.has(token)) shared += 1;
  return shared / (tokensA.size + tokensB.size - shared);
}

export function loadNxTargets(root) {
  const targets = new Map();
  for (const app of ["web", "backend", "mobile"]) {
    const projectPath = path.join(root, "apps", app, "project.json");
    if (!fs.existsSync(projectPath)) continue;
    try {
      const project = JSON.parse(fs.readFileSync(projectPath, "utf8"));
      targets.set(app, new Set(Object.keys(project.targets || {})));
    } catch {
      targets.set(app, new Set());
    }
  }
  return targets;
}

function listMarkdownLinks(markdown) {
  return [...String(markdown).matchAll(/\[[^\]]*\]\(([^)#\s]+)[^)]*\)/g)]
    .map((match) => match[1])
    .filter((target) => !/^[a-z]+:\/\//i.test(target) && !target.startsWith("mailto:"));
}

function listScriptReferences(markdown) {
  return [...String(markdown).matchAll(/(?:^|[\s"'`(&\\])((?:\.\\|\.\/)?scripts[\\/]claude[\\/][A-Za-z0-9._-]+\.(?:mjs|ps1|sh))/g)]
    .map((match) => match[1].replace(/^\.[\\/]/, "").replace(/\\/g, "/"));
}

// Names Nx resolves to its own commands before looking at a project, so `nx <target> <project>`
// runs the built-in instead (`nx migrate backend` applies no migration); only `nx run` reaches the target.
const NX_BUILTIN_COMMANDS = new Set([
  "add", "affected", "apply-locally", "clear-cache", "complete-ci-run",
  "completion", "configure-ai-agents", "connect", "connect-to-nx-cloud",
  "daemon", "dep-graph", "download-cloud-client", "exec", "fix-ci", "format",
  "format:check", "format:write", "g", "generate", "graph", "import", "init",
  "list", "login", "logout", "mcp", "migrate", "record", "release", "repair",
  "report", "reset", "run", "run-many", "show", "start-agent", "start-ci-run",
  "stop-all-agents", "sync", "sync:check", "view-logs", "watch",
]);

function listNxCommands(markdown) {
  const text = String(markdown);
  const infix = [...text.matchAll(/pnpm nx ([a-z][a-z0-9:_-]*) (web|backend|mobile)\b/g)]
    .map((match) => ({ target: match[1], project: match[2], infix: true }))
    // `pnpm nx run backend:migrate` also matches the infix shape as
    // target "run", project "backend"; the explicit pass below reads it right.
    .filter((command) => command.target !== "run");
  const explicit = [...text.matchAll(/pnpm nx run (web|backend|mobile):([a-z][a-z0-9:_-]*)/g)]
    .map((match) => ({ target: match[2], project: match[1], infix: false }));
  return [...infix, ...explicit];
}

export function validateSkill({ root, skillDir, nxTargets }) {
  const errors = [];
  const skillName = path.basename(skillDir);
  const skillPath = path.join(root, skillDir);
  const report = (message) => errors.push(`${skillDir}: ${message}`);

  const skillFile = path.join(skillPath, "SKILL.md");
  if (!fs.existsSync(skillFile)) {
    report("SKILL.md is missing");
    return { errors, frontmatter: null };
  }
  const raw = fs.readFileSync(skillFile, "utf8");
  const { ok, error, data, body } = parseFrontmatter(raw);
  if (!ok) {
    report(`SKILL.md frontmatter: ${error}`);
    return { errors, frontmatter: null };
  }

  if (!data.name) report("frontmatter is missing name");
  else {
    if (!NAME_PATTERN.test(data.name)) report(`name '${data.name}' is not kebab-case`);
    if (data.name !== skillName) report(`name '${data.name}' does not match directory '${skillName}'`);
  }
  const description = String(data.description ?? "");
  if (!description) report("frontmatter is missing description");
  else if (description.length < MIN_DESCRIPTION_LENGTH) {
    report(`description is too short to be a precise trigger (${description.length} < ${MIN_DESCRIPTION_LENGTH} chars)`);
  } else if (description.length > MAX_DESCRIPTION_LENGTH) {
    report(`description exceeds ${MAX_DESCRIPTION_LENGTH} chars`);
  }
  if (data["disable-model-invocation"] !== undefined
      && !["true", "false"].includes(String(data["disable-model-invocation"]))) {
    report("disable-model-invocation must be true or false");
  }
  if (LOOP_SKILLS.has(skillName) && String(data["disable-model-invocation"]) === "true") {
    report("a loop skill must stay model-invocable: disable-model-invocation stops /loop and the Skill tool from running it");
  }
  for (const key of Object.keys(data)) {
    if (!KNOWN_KEYS.has(key)) report(`frontmatter key '${key}' is not one Claude Code reads`);
  }
  for (const field of ["allowed-tools", "disallowed-tools"]) {
    for (const tool of splitCommaList(data[field] ?? [])) {
      if (!TOOL_PATTERN.test(tool)) report(`${field} entry '${tool}' is not a known tool form`);
    }
  }

  const lineCount = raw.split(/\r?\n/).length;
  if (lineCount > MAX_SKILL_LINES) report(`SKILL.md has ${lineCount} lines; keep it under ${MAX_SKILL_LINES} and move detail to references/`);

  const referenceBodies = [];
  for (const entry of fs.readdirSync(skillPath, { withFileTypes: true })) {
    if (entry.isFile()) {
      if (entry.name !== "SKILL.md") report(`unexpected root file '${entry.name}'; only SKILL.md plus references/, scripts/, assets/ subdirectories are allowed`);
      continue;
    }
    if (!ALLOWED_SUBDIRECTORIES.has(entry.name)) {
      report(`unexpected subdirectory '${entry.name}'`);
      continue;
    }
    for (const child of fs.readdirSync(path.join(skillPath, entry.name), { withFileTypes: true })) {
      if (child.isDirectory()) {
        report(`'${entry.name}/${child.name}' nests deeper than one reference level`);
        continue;
      }
      if (entry.name === "references") {
        const referenceRaw = fs.readFileSync(path.join(skillPath, entry.name, child.name), "utf8");
        const referenceLines = referenceRaw.split(/\r?\n/).length;
        if (referenceLines > MAX_REFERENCE_LINES) {
          report(`references/${child.name} has ${referenceLines} lines; keep references under ${MAX_REFERENCE_LINES}`);
        }
        if (listMarkdownLinks(referenceRaw).some((target) => /references[\\/]/.test(target))) {
          report(`references/${child.name} links to another reference; keep at most one reference level`);
        }
        referenceBodies.push(referenceRaw);
      }
    }
  }

  const allContent = [body, ...referenceBodies].join("\n");
  for (const link of listMarkdownLinks(body)) {
    const resolved = path.resolve(skillPath, link);
    const fromRepo = path.resolve(root, link);
    if (!fs.existsSync(resolved) && !fs.existsSync(fromRepo)) report(`broken link target '${link}'`);
  }
  for (const script of new Set(listScriptReferences(allContent))) {
    if (!fs.existsSync(path.join(root, script))) report(`references missing script '${script}'`);
  }
  for (const { target, project, infix } of listNxCommands(allContent)) {
    const known = nxTargets.get(project);
    if (known && !known.has(target)) report(`command 'pnpm nx ${target} ${project}' names an unknown Nx target`);
    if (infix && known?.has(target) && NX_BUILTIN_COMMANDS.has(target)) {
      report(
        `command 'pnpm nx ${target} ${project}' runs Nx's own '${target}' command, not the project target; write 'pnpm nx run ${project}:${target}'`,
      );
    }
  }

  return { errors, frontmatter: data };
}

export function validateSkills({ root }) {
  const errors = [];
  const skipped = [];
  const owned = [];

  for (const skillRoot of SKILL_ROOTS) {
    const absolute = path.join(root, skillRoot);
    if (!fs.existsSync(absolute)) continue;
    for (const entry of fs.readdirSync(absolute, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue;
      const skillDir = `${skillRoot}/${entry.name}`;
      if (!entry.name.startsWith("drively-")) {
        // A vendored skill keeps its upstream layout, but it still has to load and stay readable.
        skipped.push(skillDir);
        const skillFile = path.join(absolute, entry.name, "SKILL.md");
        if (!fs.existsSync(skillFile)) {
          errors.push(`${skillDir}: SKILL.md is missing`);
          continue;
        }
        const raw = fs.readFileSync(skillFile, "utf8");
        const { ok, error, data } = parseFrontmatter(raw);
        if (!ok) errors.push(`${skillDir}: SKILL.md frontmatter: ${error}`);
        else if (!data.description) errors.push(`${skillDir}: frontmatter is missing description`);
        else if (data.name && data.name !== entry.name) errors.push(`${skillDir}: name '${data.name}' does not match directory`);
        const lines = raw.split(/\r?\n/).length;
        if (lines > MAX_VENDORED_SKILL_LINES) errors.push(`${skillDir}: SKILL.md has ${lines} lines; a vendored skill stays under ${MAX_VENDORED_SKILL_LINES}`);
        continue;
      }
      owned.push({ skillDir, ...validateSkill({ root, skillDir, nxTargets: loadNxTargets(root) }) });
    }
  }

  for (const { errors: skillErrors } of owned) errors.push(...skillErrors);

  const seen = new Map();
  for (const { skillDir, frontmatter } of owned) {
    const name = frontmatter?.name;
    if (!name) continue;
    if (seen.has(name)) errors.push(`duplicate skill name '${name}' in ${seen.get(name)} and ${skillDir}`);
    else seen.set(name, skillDir);
  }

  const invocable = owned.filter(({ frontmatter }) =>
    frontmatter?.description && String(frontmatter["disable-model-invocation"]) !== "true");
  for (let a = 0; a < invocable.length; a += 1) {
    for (let b = a + 1; b < invocable.length; b += 1) {
      const overlap = descriptionOverlap(invocable[a].frontmatter.description, invocable[b].frontmatter.description);
      if (overlap >= OVERLAP_LIMIT) {
        errors.push(`trigger overlap ${overlap.toFixed(2)} between ${invocable[a].skillDir} and ${invocable[b].skillDir}; sharpen the descriptions`);
      }
    }
  }

  return { errors, skipped, checked: owned.length };
}

function main() {
  const root = process.cwd();
  const { errors, skipped, checked } = validateSkills({ root });
  for (const skillDir of skipped) console.log(`SKIP third-party skill ${skillDir}`);
  for (const error of errors) console.error(`ERROR: ${error}`);
  console.log(`SKILL_VALIDATION checked=${checked} skipped=${skipped.length} errors=${errors.length}`);
  if (errors.length) process.exitCode = 1;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
