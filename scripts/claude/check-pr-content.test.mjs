#!/usr/bin/env node
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const script = path.join(path.dirname(fileURLToPath(import.meta.url)), "check-pr-content.mjs");
const repo = fs.mkdtempSync(path.join(os.tmpdir(), "drively-pr-content-"));
const run = (command, args) => spawnSync(command, args, { cwd: repo, encoding: "utf8" });
let failed = 0;
function check(name, condition, detail) {
  console.log(`${condition ? "PASS" : "FAIL"} ${name}${condition ? "" : `: ${detail}`}`);
  if (!condition) failed += 1;
}

const metadata = `Stack-ID: TEST-001
Slice: 1/1
Base-branch: main
Depends-on: none
Backlog-status: complete
Next-slice: none
Verification: passed
Changed-lines: 2
Recovery-attempt: 0
Subagents-used: none`;
const validBody = `## Cel
Sprawdzenie polityki opisu PR-a.

## Zakres zmian
Dodano małą zmianę testową.

## Testy
- test jednostkowy

## Dowody weryfikacji
- test: zakończony powodzeniem

## Ryzyka i ograniczenia
Brak.

${metadata}
`;

try {
  run("git", ["init", "-q", "-b", "main"]);
  run("git", ["config", "user.name", "Content Test"]);
  run("git", ["config", "user.email", "content@example.invalid"]);
  fs.writeFileSync(path.join(repo, "source.txt"), "one\n");
  run("git", ["add", "."]);
  run("git", ["commit", "-qm", "base"]);
  run("git", ["switch", "-qc", "claude/test"]);
  fs.appendFileSync(path.join(repo, "source.txt"), "two\n");
  run("git", ["add", "."]);
  run("git", ["commit", "-qm", "test: zmiana"]);

  const bodyPath = path.join(repo, "body.md");
  fs.writeFileSync(bodyPath, validBody);
  const valid = run(process.execPath, [script, "--base", "main", "--body-file", bodyPath]);
  check("accepts Polish PR body without attribution", valid.status === 0, valid.stderr || valid.stdout);

  fs.writeFileSync(bodyPath, validBody.replace("Verification: passed", "Verification: blocked"));
  const inconsistentComplete = run(process.execPath, [script, "--base", "main", "--body-file", bodyPath]);
  check(
    "rejects complete backlog with blocked verification",
    inconsistentComplete.status === 2 && inconsistentComplete.stderr.includes("complete backlog requires Verification: passed"),
    inconsistentComplete.stderr || inconsistentComplete.stdout,
  );

  const blockedBody = validBody
    .replace("Backlog-status: complete", "Backlog-status: blocked")
    .replace("Next-slice: none", "Next-slice: Uruchomić testy backendu po przywróceniu infrastruktury.")
    .replace("Verification: passed", "Verification: blocked");
  fs.writeFileSync(bodyPath, blockedBody);
  const validBlocked = run(process.execPath, [script, "--base", "main", "--body-file", bodyPath]);
  check("accepts coherent blocked draft metadata", validBlocked.status === 0, validBlocked.stderr || validBlocked.stdout);

  fs.writeFileSync(bodyPath, validBody.replace("## Cel", "## What") + "\nCo-Authored-By: Bot <bot@example.invalid>\n");
  const invalidBody = run(process.execPath, [script, "--base", "main", "--body-file", bodyPath]);
  check("rejects English heading and attribution", invalidBody.status === 2 && invalidBody.stderr.includes("missing Polish heading") && invalidBody.stderr.includes("PR body contains Co-Authored-By"), invalidBody.stderr || invalidBody.stdout);

  fs.writeFileSync(bodyPath, validBody);
  run("git", ["commit", "--allow-empty", "-m", "test: autor", "-m", "Co-Authored-By: Bot <bot@example.invalid>"]);
  const invalidCommit = run(process.execPath, [script, "--base", "main", "--body-file", bodyPath]);
  check("rejects commit co-author trailer", invalidCommit.status === 2 && invalidCommit.stderr.includes("commit contains Co-Authored-By"), invalidCommit.stderr || invalidCommit.stdout);
} finally {
  fs.rmSync(repo, { recursive: true, force: true });
}

if (failed) process.exit(1);
