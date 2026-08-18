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
  const queue = path.join(repo, "docs/backlog/launch-2026.md");
  run("git", ["init", "-q", "-b", "main"]);
  run("git", ["config", "user.name", "Content Test"]);
  run("git", ["config", "user.email", "content@example.invalid"]);
  fs.mkdirSync(path.dirname(queue), { recursive: true });
  fs.writeFileSync(path.join(repo, "source.txt"), "one\n");
  fs.writeFileSync(queue, "| L26-TEST-01 | P0 | ⬜ |\n");
  run("git", ["add", "."]);
  run("git", ["commit", "-qm", "base"]);
  run("git", ["switch", "-qc", "claude/test"]);
  fs.appendFileSync(path.join(repo, "source.txt"), "two\n");
  fs.writeFileSync(queue, "| L26-TEST-01 | P0 | 🟡 (1/2) |\n");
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

  // A slice whose status never reaches the queue is invisible after the merge:
  // the next run reads `⬜` and starts it again from scratch.
  run("git", ["switch", "-q", "main"]);
  run("git", ["switch", "-qc", "claude/test-no-queue"]);
  fs.appendFileSync(path.join(repo, "source.txt"), "three\n");
  run("git", ["add", "."]);
  run("git", ["commit", "-qm", "test: zmiana bez kolejki"]);
  fs.writeFileSync(bodyPath, validBody);
  const missingQueue = run(process.execPath, [script, "--base", "main", "--body-file", bodyPath]);
  check(
    "rejects slice that does not update the canonical queue",
    missingQueue.status === 2 && missingQueue.stderr.includes("docs/backlog/launch-2026.md"),
    missingQueue.stderr || missingQueue.stdout,
  );

  // An infra / config PR carries no slice metadata, so it owes only the
  // no-attribution rule, not a launch-2026 row (still on claude/test-no-queue,
  // which changes source.txt and never touches the queue).
  const infraBody = "## Zmiana konfiguracji\nUsunięto martwy target formatu.\n";
  fs.writeFileSync(bodyPath, infraBody);
  const infra = run(process.execPath, [script, "--base", "main", "--body-file", bodyPath]);
  check(
    "accepts an infra PR without backlog metadata or queue change",
    infra.status === 0 && infra.stdout.includes("infra PR"),
    infra.stderr || infra.stdout,
  );

  fs.writeFileSync(bodyPath, `${infraBody}\nCo-Authored-By: Bot <bot@example.invalid>\n`);
  const infraAttributed = run(process.execPath, [script, "--base", "main", "--body-file", bodyPath]);
  check(
    "still rejects attribution on an infra PR",
    infraAttributed.status === 2 && infraAttributed.stderr.includes("Co-Authored-By"),
    infraAttributed.stderr || infraAttributed.stdout,
  );

  // The remote base wins over a stale local one. GitHub stamps every squash
  // merge with a Co-authored-by trailer naming the human it squashed, so a
  // local `main` left behind by one merge drags that trailer into the range
  // and rejects a branch that carries nothing of the sort. Worktrees make the
  // lag ordinary: `main` is checked out elsewhere and simply does not move.
  run("git", ["switch", "-q", "main"]);
  run("git", ["switch", "-qc", "already-merged"]);
  run("git", ["commit", "--allow-empty", "-qm", "feat: cudzy squash", "-m", "Co-authored-by: Ktos <ktos@example.invalid>"]);
  run("git", ["update-ref", "refs/remotes/origin/main", "HEAD"]);
  run("git", ["switch", "-qc", "claude/na-swiezym-main"]);
  fs.appendFileSync(path.join(repo, "source.txt"), "four\n");
  fs.writeFileSync(queue, "| L26-TEST-01 | P0 | 🟡 (2/2) |\n");
  run("git", ["add", "."]);
  run("git", ["commit", "-qm", "test: czysty commit"]);
  fs.writeFileSync(bodyPath, validBody);
  const staleLocalBase = run(process.execPath, [script, "--base", "main", "--body-file", bodyPath]);
  check(
    "reads the remote base, so a stale local main does not import somebody else's trailer",
    staleLocalBase.status === 0,
    staleLocalBase.stderr || staleLocalBase.stdout,
  );

} finally {
  fs.rmSync(repo, { recursive: true, force: true });
}

if (failed) process.exit(1);
