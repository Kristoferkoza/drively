#!/usr/bin/env node
import assert from "node:assert/strict";
import test from "node:test";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { commentText, findViolations } from "./language-guard.mjs";

const HOOK = path.join(path.dirname(fileURLToPath(import.meta.url)), "language-guard.mjs");

function runHook({ tool_name = "Edit", file_path = "apps/web/src/x.ts", ...rest }) {
  const result = spawnSync(process.execPath, [HOOK], {
    input: JSON.stringify({ tool_name, tool_input: { file_path, ...rest } }),
    encoding: "utf8",
  });
  return { status: result.status, stdout: result.stdout };
}

test("flags a Polish line comment in a TypeScript file", () => {
  const violations = findViolations("apps/web/src/lesson.ts", "// zwraca liczbę godzin kursanta\nconst hours = 1;");
  assert.equal(violations.length, 1);
  assert.equal(violations[0].kind, "comment");
  assert.equal(violations[0].line, 1);
});

test("allows an English comment quoting a Polish label", () => {
  const source = '// The button reads "Zapisz zmiany" in the school panel.\nconst label = "Zapisz zmiany";';
  assert.deepEqual(findViolations("apps/web/src/x.tsx", source), []);
});

test("allows Polish UI strings outside comments", () => {
  const source = 'const heading = "Nadchodzące lekcje";\nreturn <h1>{heading}</h1>;';
  assert.deepEqual(findViolations("apps/web/src/x.tsx", source), []);
});

// The exact line CLAUDE.md quotes as already corrected. It carries no
// diacritic, so it is the case a character-class check alone would miss.
test("flags a Polish test name written without diacritics", () => {
  const violations = findViolations("apps/web/tests/lesson.test.ts", 'it("ma tekst 12 px", () => {});');
  assert.equal(violations.length, 1);
  assert.equal(violations[0].kind, "test-name");
  assert.equal(violations[0].text, "ma tekst 12 px");
});

test("flags a Polish test name written with diacritics", () => {
  const violations = findViolations("apps/web/tests/x.test.ts", 'describe("płatności kursanta", () => {});');
  assert.equal(violations.length, 1);
});

test("ignores a link inside an English comment", () => {
  const source = "// see docs/development/api.md and https://example.com/ma/lekcje for the contract";
  assert.deepEqual(findViolations("apps/web/src/x.ts", source), []);
});

test("accepts an English test name asserting Polish copy", () => {
  const source = 'it("renders the Polish empty state", () => { expect(text).toBe("Brak lekcji"); });';
  assert.deepEqual(findViolations("apps/web/tests/x.test.ts", source), []);
});

test("flags a Polish comment in Python", () => {
  const violations = findViolations("apps/backend/apps/school/services.py", "# sprawdza przynależność do szkoły\nreturn True");
  assert.equal(violations.length, 1);
});

test("ignores a hash inside a Python string literal", () => {
  assert.equal(commentText('label = "cena # sztuka wynosi"', ".py"), null);
});

test("ignores the double slash inside a URL", () => {
  assert.equal(commentText("const url = 'https://przykład.pl/lekcje';", ".ts"), null);
});

test("flags a trailing Polish comment after code", () => {
  const violations = findViolations("apps/web/src/x.ts", "const total = 1; // suma wszystkich lekcji");
  assert.equal(violations.length, 1);
});

test("flags a Polish line inside a block comment", () => {
  const violations = findViolations("apps/web/src/x.ts", "/*\n * liczy dostępność instruktora\n */");
  assert.equal(violations.length, 1);
  assert.equal(violations[0].line, 2);
});

test("ignores files that are not code", () => {
  assert.deepEqual(findViolations("docs/features/lekcje.md", "# Lekcje kursanta"), []);
  assert.deepEqual(findViolations("docs/backlog/launch-2026.md", "| Kolejność | Cel |"), []);
});

test("stays silent for clean code", () => {
  const result = runHook({ new_string: "// counts booked lessons\nconst booked = 1;" });
  assert.equal(result.status, 0);
  assert.equal(result.stdout, "");
});

test("reports through additionalContext without failing the edit", () => {
  const result = runHook({ new_string: "// liczy zajęte terminy\nconst booked = 1;" });
  assert.equal(result.status, 0, "an advisory hook never blocks the edit");
  const payload = JSON.parse(result.stdout);
  assert.equal(payload.hookSpecificOutput.hookEventName, "PostToolUse");
  assert.match(payload.hookSpecificOutput.additionalContext, /Language convention/);
});

test("reads the whole file for Write and ignores other tools", () => {
  const comment = "// zwraca liczbę wolnych terminów instruktora\n";
  const written = runHook({ tool_name: "Write", content: comment });
  assert.match(JSON.parse(written.stdout).hookSpecificOutput.additionalContext, /line 1/);

  const other = runHook({ tool_name: "Bash", new_string: comment });
  assert.equal(other.stdout, "");
});

// Both were false positives on the real tree before the threshold: a correct
// English comment naming a Polish artifact or an amount in złote.
test("allows an English comment naming a Polish artifact in parentheses", () => {
  const source = "// L26-DOC-08: the training register (książka ewidencji osób szkolonych) the school prints";
  assert.deepEqual(findViolations("apps/web/src/x.ts", source), []);
});

test("allows an English comment quoting amounts in złote", () => {
  const source = "// on a 4500 zł course, 225 zł against 67.50 zł is the whole difference";
  assert.deepEqual(findViolations("scripts/claude/x.mjs", source), []);
});
