#!/usr/bin/env node
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { classifyStartFailure, handshake, readMcpConfig } from "./diagnose-playwright-mcp.mjs";

let failed = 0;
function check(name, ok, detail = "") {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${ok ? "" : ` ${detail}`}`);
  if (!ok) failed += 1;
}

check("classify missing browser", classifyStartFailure("browserType.launch: Executable doesn't exist at C:\\x") === "no-browser");
check("classify install hint", classifyStartFailure("Please run playwright install") === "no-browser");
check("classify missing module", classifyStartFailure("Error [ERR_MODULE_NOT_FOUND]: Cannot find module 'x'") === "no-dependency");
check("classify generic start error", classifyStartFailure("boom") === "start-error");

const root = mkdtempSync(path.join(tmpdir(), "drively-mcp-diagnose-"));
try {
  check("missing .mcp.json", readMcpConfig(root).status === "no-config");
  writeFileSync(path.join(root, ".mcp.json"), "{not json");
  check("invalid .mcp.json", readMcpConfig(root).detail.includes("not valid JSON"));
  writeFileSync(path.join(root, ".mcp.json"), JSON.stringify({ mcpServers: {} }));
  check("missing playwright server", readMcpConfig(root).detail.includes("no playwright server"));
  writeFileSync(path.join(root, ".mcp.json"), JSON.stringify({ mcpServers: { playwright: { command: "node", args: ["server.mjs"] } } }));
  check("config ok", readMcpConfig(root).status === "config-ok");

  const fakeServer = (tools) => `
    let buffer = "";
    process.stdin.on("data", (chunk) => {
      buffer += chunk;
      let index;
      while ((index = buffer.indexOf("\\n")) >= 0) {
        const line = buffer.slice(0, index); buffer = buffer.slice(index + 1);
        if (!line.trim()) continue;
        const message = JSON.parse(line);
        if (message.id === 1) process.stdout.write(JSON.stringify({ jsonrpc: "2.0", id: 1, result: { capabilities: {} } }) + "\\n");
        if (message.id === 2) process.stdout.write(JSON.stringify({ jsonrpc: "2.0", id: 2, result: { tools: ${tools} } }) + "\\n");
      }
    });
  `;
  const serverDir = mkdirSync(path.join(root, "srv"), { recursive: true }) ?? path.join(root, "srv");

  writeFileSync(path.join(root, "srv", "ok.mjs"), fakeServer('[{ name: "browser_snapshot" }]'));
  const okResult = await handshake({ command: process.execPath, args: [path.join(root, "srv", "ok.mjs")], cwd: root, timeoutMs: 8000 });
  check("handshake ok with tools", okResult.status === "ok" && okResult.tools.includes("browser_snapshot"), JSON.stringify(okResult));

  writeFileSync(path.join(root, "srv", "empty.mjs"), fakeServer("[]"));
  const emptyResult = await handshake({ command: process.execPath, args: [path.join(root, "srv", "empty.mjs")], cwd: root, timeoutMs: 8000 });
  check("handshake without tools", emptyResult.status === "no-tools", JSON.stringify(emptyResult));

  writeFileSync(path.join(root, "srv", "dies.mjs"), 'process.stderr.write("Executable doesn\'t exist; run playwright install"); process.exit(1);');
  const deadResult = await handshake({ command: process.execPath, args: [path.join(root, "srv", "dies.mjs")], cwd: root, timeoutMs: 8000 });
  check("crash classified as no-browser", deadResult.status === "no-browser", JSON.stringify(deadResult));

  const missingResult = await handshake({ command: path.join(root, "no-such-binary.exe"), args: [], cwd: root, timeoutMs: 8000 });
  check("spawn failure is stdio-error", missingResult.status === "stdio-error", JSON.stringify(missingResult));
} finally {
  rmSync(root, { recursive: true, force: true });
}

if (failed) {
  console.error(`${failed} playwright-mcp diagnose test(s) failed`);
  process.exit(1);
}
console.log("All playwright-mcp diagnose tests passed");
