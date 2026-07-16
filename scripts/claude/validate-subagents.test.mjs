#!/usr/bin/env node
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { validateSubagents } from "./validate-subagents.mjs";

function makeRoot(files) {
  const root = mkdtempSync(path.join(tmpdir(), "drively-subagent-validation-"));
  for (const [relative, content] of Object.entries(files)) {
    const absolute = path.join(root, relative);
    mkdirSync(path.dirname(absolute), { recursive: true });
    writeFileSync(absolute, content);
  }
  return root;
}

function agentMd(name, { description = `Read-only ${name} role for bounded Drively work.`, tools = "Read, Grep, Glob", extra = "" } = {}) {
  return `---\nname: ${name}\ndescription: ${description}\ntools: ${tools}\n${extra}---\nBody.\n`;
}

const cases = [
  {
    name: "valid read-only agent passes",
    files: { ".claude/agents/drively-scout.md": agentMd("drively-scout", { extra: "model: sonnet\neffort: low\nmaxTurns: 8\npermissionMode: plan\n" }) },
    expect: (result) => result.errors.length === 0 && result.checked === 1,
  },
  {
    name: "approved editing agent passes",
    files: { ".claude/agents/drively-night.md": agentMd("drively-night", { tools: "Read, Edit, Write, Bash", extra: "isolation: worktree\n" }) },
    expect: (result) => result.errors.length === 0,
  },
  {
    name: "unapproved editing agent fails",
    files: { ".claude/agents/drively-scout.md": agentMd("drively-scout", { tools: "Read, Edit" }) },
    expect: (result) => result.errors.some((error) => error.includes("not an approved editing role")),
  },
  {
    name: "missing tools list fails",
    files: { ".claude/agents/drively-scout.md": "---\nname: drively-scout\ndescription: Read-only scout for one precise question.\n---\nBody.\n" },
    expect: (result) => result.errors.some((error) => error.includes("missing explicit tools")),
  },
  {
    name: "wildcard tools fail",
    files: { ".claude/agents/drively-scout.md": agentMd("drively-scout", { tools: "*" }) },
    expect: (result) => result.errors.some((error) => error.includes("wildcard")),
  },
  {
    name: "unknown tool fails",
    files: { ".claude/agents/drively-scout.md": agentMd("drively-scout", { tools: "Read, Hammer" }) },
    expect: (result) => result.errors.some((error) => error.includes("'Hammer'")),
  },
  {
    name: "agent reference to undefined agent fails",
    files: { ".claude/agents/drively-coordinator.md": agentMd("drively-coordinator", { tools: "Read, Agent(drively-ghost)" }) },
    expect: (result) => result.errors.some((error) => error.includes("undefined subagent")),
  },
  {
    name: "agent reference to defined agent passes",
    files: {
      ".claude/agents/drively-coordinator.md": agentMd("drively-coordinator", { tools: "Read, StructuredOutput, Agent(drively-scout)" }),
      ".claude/agents/drively-scout.md": agentMd("drively-scout"),
    },
    expect: (result) => result.errors.length === 0,
  },
  {
    name: "coordinator without StructuredOutput fails",
    files: { ".claude/agents/drively-coordinator.md": agentMd("drively-coordinator", { tools: "Read, Grep, Bash" }) },
    expect: (result) => result.errors.some((error) => error.includes("must list StructuredOutput")),
  },
  {
    name: "StructuredOutput is a known tool",
    files: { ".claude/agents/drively-scout.md": agentMd("drively-scout", { tools: "Read, StructuredOutput" }) },
    expect: (result) => result.errors.length === 0,
  },
  {
    name: "self delegation fails",
    files: { ".claude/agents/drively-scout.md": agentMd("drively-scout", { tools: "Read, Agent(drively-scout)" }) },
    expect: (result) => result.errors.some((error) => error.includes("delegate to itself")),
  },
  {
    name: "name must match file name",
    files: { ".claude/agents/drively-scout.md": agentMd("drively-lookout") },
    expect: (result) => result.errors.some((error) => error.includes("does not match file name")),
  },
  {
    name: "unknown model fails",
    files: { ".claude/agents/drively-scout.md": agentMd("drively-scout", { extra: "model: gpt\n" }) },
    expect: (result) => result.errors.some((error) => error.includes("unknown model")),
  },
  {
    name: "invalid maxTurns fails",
    files: { ".claude/agents/drively-scout.md": agentMd("drively-scout", { extra: "maxTurns: many\n" }) },
    expect: (result) => result.errors.some((error) => error.includes("maxTurns")),
  },
  {
    name: "duplicate descriptions fail",
    files: {
      ".claude/agents/drively-scout.md": agentMd("drively-scout", { description: "Identical duty." }),
      ".claude/agents/drively-lookout.md": agentMd("drively-lookout", { description: "Identical duty." }),
    },
    expect: (result) => result.errors.some((error) => error.includes("description duplicates")),
  },
  {
    name: "mcpServers without .mcp.json fails",
    files: { ".claude/agents/drively-browser.md": agentMd("drively-browser", { extra: "mcpServers: playwright\n" }) },
    expect: (result) => result.errors.some((error) => error.includes(".mcp.json does not exist")),
  },
  {
    name: "mcpServers defined in .mcp.json passes",
    files: {
      ".claude/agents/drively-browser.md": agentMd("drively-browser", { tools: "Read, mcp__playwright__browser_snapshot", extra: "mcpServers: playwright\n" }),
      ".mcp.json": JSON.stringify({ mcpServers: { playwright: { type: "stdio", command: "node" } } }),
    },
    expect: (result) => result.errors.length === 0,
  },
  {
    name: "mcpServers missing from .mcp.json fails",
    files: {
      ".claude/agents/drively-browser.md": agentMd("drively-browser", { extra: "mcpServers: chrome\n" }),
      ".mcp.json": JSON.stringify({ mcpServers: { playwright: { type: "stdio", command: "node" } } }),
    },
    expect: (result) => result.errors.some((error) => error.includes("not defined in .mcp.json")),
  },
];

let failed = 0;
for (const testCase of cases) {
  const root = makeRoot(testCase.files);
  try {
    const result = validateSubagents({ root });
    const ok = testCase.expect(result);
    console.log(`${ok ? "PASS" : "FAIL"} ${testCase.name}`);
    if (!ok) {
      failed += 1;
      console.log(`  errors: ${JSON.stringify(result.errors)}`);
    }
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

if (failed) {
  console.error(`${failed} subagent-validation test(s) failed`);
  process.exit(1);
}
console.log("All subagent-validation tests passed");
