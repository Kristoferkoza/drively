#!/usr/bin/env node
// Deterministic validator for the .claude/agents/*.md subagent definitions.
// Encodes the repository policy: narrow tools, one editing role, no wildcard
// access, and Agent()/mcpServers references that actually exist.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseFrontmatter, splitCommaList } from "./md-frontmatter.mjs";

const AGENTS_DIR = ".claude/agents";
const NAME_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const BASE_TOOLS = new Set(["Read", "Grep", "Glob", "Edit", "Write", "Bash", "PowerShell", "Skill", "StructuredOutput"]);
const MODELS = new Set(["sonnet", "opus", "haiku", "inherit"]);
const EFFORTS = new Set(["low", "medium", "high"]);
const PERMISSION_MODES = new Set(["plan", "default", "acceptEdits", "dontAsk"]);
// The only role allowed to edit files; every other subagent is read-only by policy.
const EDITING_AGENTS = new Set(["drively-night"]);
// An explicit tools list is an allowlist, so it also hides the internal
// StructuredOutput tool. Agents the night runner drives with --json-schema must
// list it, or the CLI silently returns prose instead of structured_output.
const STRUCTURED_OUTPUT_AGENTS = new Set(["drively-coordinator"]);
const MAX_DESCRIPTION_LENGTH = 1024;

function toolKind(tool) {
  if (BASE_TOOLS.has(tool)) return { kind: "base" };
  const agentRef = tool.match(/^Agent\(([a-z0-9-]+)\)$/);
  if (agentRef) return { kind: "agent", target: agentRef[1] };
  if (/^mcp__[A-Za-z0-9_]+__[A-Za-z0-9_*-]+$/.test(tool) || /^mcp__[A-Za-z0-9_]+$/.test(tool)) return { kind: "mcp" };
  return { kind: "unknown" };
}

export function loadMcpServerNames(root) {
  const mcpPath = path.join(root, ".mcp.json");
  if (!fs.existsSync(mcpPath)) return null;
  try {
    return new Set(Object.keys(JSON.parse(fs.readFileSync(mcpPath, "utf8")).mcpServers || {}));
  } catch {
    return new Set();
  }
}

export function validateSubagents({ root }) {
  const errors = [];
  const agentsPath = path.join(root, AGENTS_DIR);
  if (!fs.existsSync(agentsPath)) return { errors: [`${AGENTS_DIR} directory is missing`], checked: 0 };

  const files = fs.readdirSync(agentsPath).filter((file) => file.endsWith(".md"));
  const definitions = new Map();

  for (const file of files) {
    const agentRef = `${AGENTS_DIR}/${file}`;
    const report = (message) => errors.push(`${agentRef}: ${message}`);
    const { ok, error, data } = parseFrontmatter(fs.readFileSync(path.join(agentsPath, file), "utf8"));
    if (!ok) {
      report(`frontmatter: ${error}`);
      continue;
    }

    const expectedName = file.replace(/\.md$/, "");
    if (!data.name) report("missing name");
    else {
      if (!NAME_PATTERN.test(data.name)) report(`name '${data.name}' is not kebab-case`);
      if (data.name !== expectedName) report(`name '${data.name}' does not match file name '${expectedName}'`);
      if (definitions.has(data.name)) report(`duplicate agent name '${data.name}'`);
    }
    const description = String(data.description ?? "");
    if (!description) report("missing description");
    else if (description.length > MAX_DESCRIPTION_LENGTH) report(`description exceeds ${MAX_DESCRIPTION_LENGTH} chars`);

    if (data.tools === undefined) report("missing explicit tools list; subagents must not inherit every tool");
    const tools = splitCommaList(data.tools ?? []);
    if (tools.includes("*")) report("wildcard tools access is forbidden");

    if (data.model !== undefined && !MODELS.has(String(data.model))) report(`unknown model '${data.model}'`);
    if (data.effort !== undefined && !EFFORTS.has(String(data.effort))) report(`unknown effort '${data.effort}'`);
    if (data.permissionMode !== undefined && !PERMISSION_MODES.has(String(data.permissionMode))) {
      report(`permissionMode '${data.permissionMode}' is not an approved mode`);
    }
    if (data.maxTurns !== undefined && (!/^\d+$/.test(String(data.maxTurns)) || Number(data.maxTurns) < 1)) {
      report(`maxTurns '${data.maxTurns}' must be a positive integer`);
    }
    if (data.isolation !== undefined && data.isolation !== "worktree") report(`isolation '${data.isolation}' is not supported`);

    definitions.set(data.name ?? expectedName, { agentRef, data, tools });
  }

  const mcpServers = loadMcpServerNames(root);
  for (const [name, { agentRef, data, tools }] of definitions) {
    const report = (message) => errors.push(`${agentRef}: ${message}`);
    const editable = tools.some((tool) => ["Edit", "Write"].includes(tool));
    if (editable && !EDITING_AGENTS.has(name)) {
      report("has Edit/Write tools but is not an approved editing role");
    }
    if (STRUCTURED_OUTPUT_AGENTS.has(name) && !tools.includes("StructuredOutput")) {
      report("must list StructuredOutput; the night runner drives it with --json-schema and cannot read a prose result");
    }
    for (const tool of tools) {
      const parsed = toolKind(tool);
      if (parsed.kind === "unknown") report(`tool '${tool}' is not a known tool form`);
      if (parsed.kind === "agent" && !definitions.has(parsed.target)) {
        report(`Agent(${parsed.target}) references an undefined subagent`);
      }
      if (parsed.kind === "agent" && parsed.target === name) report("subagent must not delegate to itself");
    }
    for (const server of splitCommaList(data.mcpServers ?? [])) {
      if (mcpServers === null) report(`mcpServers names '${server}' but .mcp.json does not exist`);
      else if (!mcpServers.has(server)) report(`mcpServers names '${server}' which is not defined in .mcp.json`);
    }
  }

  const seenDescriptions = new Map();
  for (const [, { agentRef, data }] of definitions) {
    const description = String(data.description ?? "").trim().toLowerCase();
    if (!description) continue;
    if (seenDescriptions.has(description)) {
      errors.push(`${agentRef}: description duplicates ${seenDescriptions.get(description)}; responsibilities must be distinguishable`);
    } else seenDescriptions.set(description, agentRef);
  }

  return { errors, checked: definitions.size };
}

function main() {
  const { errors, checked } = validateSubagents({ root: process.cwd() });
  for (const error of errors) console.error(`ERROR: ${error}`);
  console.log(`SUBAGENT_VALIDATION checked=${checked} errors=${errors.length}`);
  if (errors.length) process.exitCode = 1;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
