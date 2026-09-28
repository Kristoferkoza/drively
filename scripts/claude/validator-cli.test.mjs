#!/usr/bin/env node
// Tests for the shared validator shell. A plain Node script, non-zero exit on failure.
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";

let failed = 0;
function check(name, condition) {
  console.log(`${condition ? "PASS" : "FAIL"} ${name}`);
  if (!condition) failed += 1;
}

// A throwaway validator whose outcome comes from its first argument, run as its own process
// because the shell only acts when the module is the script node started.
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "validator-cli-"));
const script = path.join(dir, "fake.mjs");
const helper = pathToFileURL(path.resolve("scripts/claude/validator-cli.mjs")).href;
fs.writeFileSync(
  script,
  `import { runValidator } from ${JSON.stringify(helper)};
const mode = process.argv[2];
runValidator(import.meta.url, () => {
  if (mode === "throw") throw new Error("boom");
  return { errors: mode === "fail" ? ["broken"] : [] };
}, (result) => \`FAKE errors=\${result.errors.length}\`);
`,
);
const run = (...args) => spawnSync(process.execPath, [script, ...args], { encoding: "utf8" });

try {
  const ok = run("pass");
  check("a clean result prints the summary and exits 0", ok.status === 0 && ok.stdout.trim() === "FAKE errors=0");

  const fail = run("fail");
  check("an error is printed with its prefix and exits 1", fail.status === 1 && fail.stderr.includes("ERROR: broken"));

  const thrown = run("throw");
  check("a thrown check exits 1 with its message", thrown.status === 1 && thrown.stderr.includes("ERROR: boom"));

  const json = run("fail", "--json");
  check("--json prints the whole result and keeps the exit code", json.status === 1 && JSON.parse(json.stdout).errors[0] === "broken");

  const imported = spawnSync(process.execPath, ["--input-type=module", "-e", `await import(${JSON.stringify(pathToFileURL(script).href)})`], {
    encoding: "utf8",
  });
  check("importing the module runs nothing", imported.status === 0 && imported.stdout === "" && imported.stderr === "");
} finally {
  fs.rmSync(dir, { recursive: true, force: true });
}

if (failed) process.exit(1);
