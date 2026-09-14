#!/usr/bin/env node
// Diagnoses the project Playwright MCP server and classifies the failure mode:
//   no-config | no-dependency | no-browser | stdio-error | start-error |
//   no-tools | ok
// Approval status cannot be read outside Claude Code; the human step is
// documented in docs/development/browser-qa.md.
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

export function classifyStartFailure(stderrText) {
  const text = String(stderrText ?? "");
  if (/executable doesn't exist|browser is not installed|playwright install/i.test(text)) return "no-browser";
  if (/cannot find module|err_module_not_found/i.test(text)) return "no-dependency";
  return "start-error";
}

export function readMcpConfig(root) {
  const mcpPath = path.join(root, ".mcp.json");
  if (!fs.existsSync(mcpPath)) return { status: "no-config", detail: ".mcp.json does not exist" };
  let parsed;
  try {
    parsed = JSON.parse(fs.readFileSync(mcpPath, "utf8"));
  } catch (error) {
    return { status: "no-config", detail: `.mcp.json is not valid JSON: ${error.message}` };
  }
  const server = parsed.mcpServers?.playwright;
  if (!server) return { status: "no-config", detail: ".mcp.json has no playwright server" };
  return { status: "config-ok", server };
}

function jsonRpc(id, method, params) {
  return `${JSON.stringify({ jsonrpc: "2.0", id, method, params })}\n`;
}

export function handshake({ command, args, cwd, timeoutMs = 20000 }) {
  return new Promise((resolve) => {
    const child = spawn(command, args, { cwd, stdio: ["pipe", "pipe", "pipe"] });
    let stdout = "";
    let stderr = "";
    let settled = false;
    const finish = (result) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      try { child.kill(); } catch { /* already dead */ }
      resolve({ ...result, stderr });
    };
    const timer = setTimeout(() => finish({ status: "start-error", detail: `no MCP response within ${timeoutMs} ms` }), timeoutMs);

    child.on("error", (error) => finish({ status: "stdio-error", detail: error.message }));
    // A server that dies before reading stdin must classify by its stderr, not
    // crash the diagnostic with EPIPE.
    child.stdin.on("error", () => {});
    const write = (payload) => { try { child.stdin.write(payload); } catch { /* dead pipe */ } };
    child.on("exit", (code) => {
      if (!settled) finish({ status: classifyStartFailure(stderr), detail: `server exited with code ${code} before responding` });
    });
    child.stderr.on("data", (chunk) => { stderr += chunk; });
    child.stdout.on("data", (chunk) => {
      stdout += chunk;
      for (const line of stdout.split("\n")) {
        if (!line.trim()) continue;
        let message;
        try { message = JSON.parse(line); } catch { continue; }
        if (message.id === 1 && message.result) {
          write(`${JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized" })}\n`);
          write(jsonRpc(2, "tools/list", {}));
        }
        if (message.id === 2) {
          const tools = message.result?.tools ?? [];
          if (!tools.length) return finish({ status: "no-tools", detail: "server connected but exposes no tools" });
          return finish({ status: "ok", tools: tools.map((tool) => tool.name) });
        }
        if (message.error) return finish({ status: "start-error", detail: JSON.stringify(message.error) });
      }
    });

    write(jsonRpc(1, "initialize", {
      protocolVersion: "2025-06-18",
      capabilities: {},
      clientInfo: { name: "drively-diagnose", version: "1.0.0" },
    }));
  });
}

export async function diagnose(root) {
  const config = readMcpConfig(root);
  if (config.status !== "config-ok") return { status: config.status, detail: config.detail };
  const entry = path.join(root, String(config.server.args?.[0] ?? ""));
  if (config.server.command !== "node" || !fs.existsSync(entry)) {
    return { status: "no-dependency", detail: `MCP entrypoint missing: ${entry}; run pnpm install` };
  }
  return handshake({ command: "node", args: config.server.args, cwd: root });
}

async function main() {
  const result = await diagnose(process.cwd());
  const summary = {
    status: result.status,
    detail: result.detail ?? null,
    toolCount: result.tools?.length ?? 0,
    sampleTools: (result.tools ?? []).slice(0, 8),
  };
  console.log(JSON.stringify(summary, null, 2));
  if (result.status !== "ok") {
    const hints = {
      "no-config": "Create .mcp.json with the playwright server (see docs/decisions/2026-07-15-playwright-toolchain.md).",
      "no-dependency": "Run pnpm install to restore node_modules from the lockfile.",
      "no-browser": "Run pnpm exec playwright install chromium and the install for the MCP alpha revision.",
      "stdio-error": "Check that node is on PATH and that the antivirus is not blocking the process.",
      "start-error": "Read the stderr above; the server did not answer initialize.",
      "no-tools": "The server started with no tools; check the @playwright/mcp version.",
    };
    console.error(`ERROR: ${hints[result.status] ?? "Unknown failure class."}`);
    if (result.stderr) console.error(result.stderr.slice(0, 2000));
    process.exitCode = 1;
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
