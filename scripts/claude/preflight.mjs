#!/usr/bin/env node
// Capability-aware environment preflight. Each check is a small function
// returning { id, level, capability?, ok, detail }.
//
// Levels:
//   global     - failure blocks the whole run (exit 1)
//   capability - failure blocks only tasks requiring that capability (exit 0;
//                exit 2 with --require <capability>)
//   warning    - reported, never blocking
//   info       - context only
//
// Usage: node scripts/claude/preflight.mjs [--json] [--require <cap>] [--skip-github]
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { diagnose as diagnoseMcp } from "./diagnose-playwright-mcp.mjs";
import { checkPort } from "./dev-env.mjs";

function runCmd(command, args) {
  const result = spawnSync(command, args, { encoding: "utf8", shell: process.platform === "win32" });
  return { status: result.status, stdout: (result.stdout ?? "").trim(), stderr: (result.stderr ?? "").trim(), error: result.error };
}

function versionCheck({ id, level, capability, command, args, minimum, pattern = /(\d+\.\d+\.\d+)/ }) {
  const result = runCmd(command, args);
  if (result.status !== 0 || result.error) {
    return { id, level, capability, ok: false, detail: `${command} niedostępny: ${result.stderr || result.error?.message || "brak"}` };
  }
  const found = result.stdout.match(pattern)?.[1];
  if (!found) return { id, level, capability, ok: false, detail: `nie można sparsować wersji z: ${result.stdout.slice(0, 120)}` };
  const compare = (a, b) => {
    const pa = a.split(".").map(Number);
    const pb = b.split(".").map(Number);
    for (let index = 0; index < 3; index += 1) {
      if ((pa[index] ?? 0) !== (pb[index] ?? 0)) return (pa[index] ?? 0) - (pb[index] ?? 0);
    }
    return 0;
  };
  const ok = compare(found, minimum) >= 0;
  return { id, level, capability, ok, detail: ok ? `${found} (minimum ${minimum})` : `${found} < wymagane ${minimum}` };
}

// Sprawdzaj zdolność, nie deklarację. `gh auth status` potrafi zwrócić błąd
// ("The token in keyring is invalid") przy w pełni działającym API — i blokował
// globalnie całą sesję bez żadnego powodu, mimo że `gh pr list` i `gh pr view`
// zwracały realne dane. Agent potrzebuje odczytu i tworzenia PR-ów, więc testem
// jest realne zapytanie o PR-y, a nie opinia gh o swoim keyringu.
// Rozbieżność nadal raportujemy — token bywa naprawdę bliski wygaśnięcia.
export function classifyGithubAuth({ probe, status }) {
  if (probe.status !== 0) {
    const reason = (probe.stderr || "gh pr list != 0").slice(0, 200);
    return { id: "github-auth", level: "global", ok: false, detail: `${reason} — napraw: gh auth refresh -h github.com` };
  }
  return {
    id: "github-auth",
    level: "global",
    ok: true,
    detail: status.status === 0
      ? "zalogowany"
      : "API działa, ale gh auth status zgłasza nieważny wpis w keyringu; rozważ: gh auth refresh -h github.com",
  };
}

export const checks = {
  node: () => versionCheck({ id: "node", level: "global", command: "node", args: ["--version"], minimum: "20.9.0" }),
  pnpm: () => versionCheck({ id: "pnpm", level: "global", command: "pnpm", args: ["--version"], minimum: "10.0.0" }),
  claude: () => versionCheck({ id: "claude", level: "global", command: "claude", args: ["--version"], minimum: "2.1.207" }),
  anthropicApiKey: () => ({
    id: "anthropic-api-key",
    level: "global",
    ok: !process.env.ANTHROPIC_API_KEY,
    detail: process.env.ANTHROPIC_API_KEY ? "ANTHROPIC_API_KEY jest ustawiony — sesje mają używać subskrypcji" : "brak (subskrypcja)",
  }),
  githubAuth: () => {
    const probe = runCmd("gh", ["pr", "list", "--limit", "1", "--json", "number"]);
    const status = probe.status === 0 ? runCmd("gh", ["auth", "status"]) : { status: 1 };
    return classifyGithubAuth({ probe, status });
  },
  skills: () => {
    const result = runCmd("node", ["scripts/claude/validate-skills.mjs"]);
    return { id: "skills", level: "global", ok: result.status === 0, detail: result.stdout.split(/\r?\n/).at(-1) ?? "" };
  },
  subagents: () => {
    const result = runCmd("node", ["scripts/claude/validate-subagents.mjs"]);
    return { id: "subagents", level: "global", ok: result.status === 0, detail: result.stdout.split(/\r?\n/).at(-1) ?? "" };
  },
  backlog: () => {
    const result = runCmd("node", ["scripts/claude/validate-backlog.mjs"]);
    return { id: "backlog", level: "global", ok: result.status === 0, detail: result.status === 0 ? (result.stdout.split(/\r?\n/).filter(Boolean).at(-1) ?? "") : result.stderr.split(/\r?\n/).filter(Boolean).slice(0, 3).join("; ").slice(0, 400) };
  },
  policyParity: () => {
    const result = runCmd("node", ["scripts/claude/validate-policy-parity.mjs"]);
    return { id: "policy-parity", level: "global", ok: result.status === 0, detail: result.status === 0 ? (result.stdout.split(/\r?\n/).filter(Boolean).at(-1) ?? "") : result.stderr.split(/\r?\n/).filter(Boolean).slice(0, 3).join("; ").slice(0, 400) };
  },
  tokenParity: () => {
    const result = runCmd("node", ["scripts/claude/validate-token-parity.mjs"]);
    return { id: "token-parity", level: "global", ok: result.status === 0, detail: result.status === 0 ? (result.stdout.split(/\r?\n/).filter(Boolean).at(-1) ?? "") : result.stderr.split(/\r?\n/).filter(Boolean).slice(0, 3).join("; ").slice(0, 400) };
  },
  notificationParity: () => {
    const result = runCmd("node", ["scripts/claude/validate-notification-parity.mjs"]);
    return { id: "notification-parity", level: "global", ok: result.status === 0, detail: result.status === 0 ? (result.stdout.split(/\r?\n/).filter(Boolean).at(-1) ?? "") : result.stderr.split(/\r?\n/).filter(Boolean).slice(0, 3).join("; ").slice(0, 400) };
  },
  runtimeWritable: (root = process.cwd()) => {
    try {
      const probe = path.join(root, ".claude", "runtime", `.write-probe-${process.pid}`);
      fs.mkdirSync(path.dirname(probe), { recursive: true });
      fs.writeFileSync(probe, "ok");
      fs.rmSync(probe);
      return { id: "runtime-writable", level: "global", ok: true, detail: ".claude/runtime zapisywalny" };
    } catch (error) {
      return { id: "runtime-writable", level: "global", ok: false, detail: error.message };
    }
  },
  diskSpace: (root = process.cwd()) => {
    try {
      const stats = fs.statfsSync(root);
      const freeGb = (stats.bavail * stats.bsize) / 1024 ** 3;
      return { id: "disk-space", level: "warning", ok: freeGb > 2, detail: `${freeGb.toFixed(1)} GB wolnego` };
    } catch {
      return { id: "disk-space", level: "info", ok: true, detail: "nie można odczytać (statfs niedostępny)" };
    }
  },
  podman: () => {
    const result = runCmd("podman", ["info", "--format", "json"]);
    return { id: "podman", level: "capability", capability: "podman", ok: result.status === 0, detail: result.status === 0 ? "działa" : (result.stderr || "podman info != 0").slice(0, 200) };
  },
  composeConfig: () => {
    const result = runCmd("podman", ["compose", "--project-directory", "apps/backend", "-f", "apps/backend/docker-compose.yml", "config", "--services"]);
    return { id: "compose-config", level: "capability", capability: "podman", ok: result.status === 0, detail: result.status === 0 ? result.stdout.split(/\r?\n/).filter(Boolean).join(",") : result.stderr.slice(0, 200) };
  },
  playwrightCli: () => versionCheck({ id: "playwright-cli", level: "capability", capability: "playwright", command: "pnpm", args: ["exec", "playwright", "--version"], minimum: "1.61.0" }),
  playwrightBrowser: (root = process.cwd()) => {
    try {
      const require = createRequire(path.join(root, "package.json"));
      const { chromium } = require("@playwright/test");
      const executable = chromium.executablePath();
      const ok = Boolean(executable) && fs.existsSync(executable);
      return { id: "playwright-browser", level: "capability", capability: "playwright", ok, detail: ok ? `Chromium: ${executable}` : "Chromium nie jest zainstalowany — pnpm exec playwright install chromium" };
    } catch (error) {
      return { id: "playwright-browser", level: "capability", capability: "playwright", ok: false, detail: `@playwright/test niedostępny: ${error.message.slice(0, 160)}` };
    }
  },
  playwrightMcp: async (root = process.cwd()) => {
    const result = await diagnoseMcp(root);
    return {
      id: "playwright-mcp",
      level: "capability",
      capability: "playwright",
      ok: result.status === "ok",
      detail: result.status === "ok" ? `${result.tools.length} narzędzi` : `${result.status}: ${String(result.detail ?? result.stderr ?? "").slice(0, 200)}`,
    };
  },
  webPort: async () => {
    const open = await checkPort(3001);
    return { id: "port-3001", level: "info", ok: true, detail: open ? "zajęty (web już działa albo konflikt — dev-env diagnose)" : "wolny" };
  },
  backendPort: async () => {
    const open = await checkPort(8000);
    return { id: "port-8000", level: "info", ok: true, detail: open ? "zajęty (backend, stary kontener albo martwy portproxy — dev-env diagnose)" : "wolny" };
  },
};

export function summarize(results) {
  const globalBlockers = results.filter((r) => r.level === "global" && !r.ok);
  const capabilityBlockers = results.filter((r) => r.level === "capability" && !r.ok);
  const warnings = results.filter((r) => r.level === "warning" && !r.ok);
  const blockedCapabilities = [...new Set(capabilityBlockers.map((r) => r.capability))].sort();
  return {
    ok: globalBlockers.length === 0,
    globalBlockers,
    capabilityBlockers,
    blockedCapabilities,
    warnings,
    results,
  };
}

export function formatReport(summary) {
  const lines = [];
  for (const result of summary.results) {
    const status = result.ok ? "PASS" : result.level === "global" ? "BLOCKER" : result.level === "capability" ? `CAP-BLOCKER(${result.capability})` : result.level.toUpperCase();
    lines.push(`${status.padEnd(24)} ${result.id}: ${result.detail}`);
  }
  lines.push("");
  lines.push(summary.ok ? "PREFLIGHT: OK (brak globalnych blokerów)" : `PREFLIGHT: ZABLOKOWANY globalnie (${summary.globalBlockers.map((r) => r.id).join(", ")})`);
  if (summary.blockedCapabilities.length) {
    lines.push(`Niedostępne capability: ${summary.blockedCapabilities.join(", ")} — zadania ich wymagające będą pomijane.`);
  } else {
    lines.push("Wszystkie capability dostępne.");
  }
  return lines.join("\n");
}

export async function runPreflight({ root = process.cwd(), skipGithub = false, checkSet = checks } = {}) {
  const results = [];
  for (const [name, check] of Object.entries(checkSet)) {
    if (skipGithub && name === "githubAuth") continue;
    try {
      results.push(await check(root));
    } catch (error) {
      results.push({ id: name, level: "global", ok: false, detail: `check rzucił wyjątek: ${error.message}` });
    }
  }
  return summarize(results);
}

async function main() {
  const args = process.argv.slice(2);
  const json = args.includes("--json");
  const requireIndex = args.indexOf("--require");
  const requiredCapability = requireIndex >= 0 ? args[requireIndex + 1] : null;

  const summary = await runPreflight({ skipGithub: args.includes("--skip-github") });
  console.log(json ? JSON.stringify(summary, null, 2) : formatReport(summary));
  if (!summary.ok) process.exitCode = 1;
  else if (requiredCapability && summary.blockedCapabilities.includes(requiredCapability)) process.exitCode = 2;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
