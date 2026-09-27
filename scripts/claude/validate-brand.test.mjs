#!/usr/bin/env node
// Tests for the brand guard. A plain Node script, non-zero exit on failure.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  EXCEPTIONS,
  SOURCE_FILES,
  isExcused,
  readBrandValues,
  scan,
  splitCommentLines,
} from "./validate-brand.mjs";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

// The spelling the exception list is about. Deliberately not the current brand:
// the frozen names keep the old spelling by definition, so a rename must not
// turn every one of these assertions red.
const LEGACY = /drively/i;

let failures = 0;
function test(name, fn) {
  try {
    fn();
    console.log(`PASS ${name}`);
  } catch (err) {
    failures += 1;
    console.error(`FAIL ${name}: ${err.message}`);
  }
}

test("reads a Python comment and a one-line docstring as documentation", () => {
  const { code, comments } = splitCommentLines(
    "apps/backend/apps/x.py",
    ['"""Drively-internal routes."""', "# Drively decides this", 'NAME = "Drively"'].join("\n"),
  );
  assert.deepEqual(
    comments.map((entry) => entry.line),
    [1, 2],
  );
  assert.deepEqual(
    code.map((entry) => entry.line),
    [3],
  );
});

test("keeps a multi-line Python docstring on the documentation side", () => {
  const { code } = splitCommentLines(
    "apps/backend/apps/x.py",
    ['"""', "Drively takes 5% of a deposit.", '"""', "value = 1"].join("\n"),
  );
  assert.deepEqual(
    code.map((entry) => entry.text),
    ["value = 1"],
  );
});

test("reads the three TypeScript comment forms as documentation", () => {
  const { code, comments } = splitCommentLines(
    "apps/web/src/x.tsx",
    [
      "// Drively decides this",
      "/*",
      " * Drively again",
      " */",
      "{/* Drively in JSX */}",
      "const label = 'Drively';",
    ].join("\n"),
  );
  assert.equal(comments.length, 5);
  assert.deepEqual(
    code.map((entry) => entry.text),
    ["const label = 'Drively';"],
  );
});

test("excuses the premium product code wherever it is matched", () => {
  assert.ok(isExcused("apps/backend/apps/payments/catalog.py", '"code": "drively-premium",'));
  assert.ok(
    isExcused(
      "apps/web/src/components/payments/subscription-plans/planHelpers.ts",
      "product.code === 'drively-premium'",
    ),
  );
});

test("excuses the row level security role only where it is declared", () => {
  assert.ok(isExcused("apps/backend/apps/common/db_scope.py", 'RESTRICTED_ROLE = "drively_app"'));
  assert.ok(!isExcused("apps/backend/apps/schools/models/leads.py", 'ROLE = "drively_app"'));
});

test("excuses the demo operator's signature header only in its webhook view", () => {
  const line = 'signature = request.META.get("HTTP_X_DRIVELY_DEMO_SIGNATURE", "")';
  assert.ok(isExcused("apps/backend/apps/payments/api/webhooks.py", line));
  assert.ok(!isExcused("apps/backend/apps/payments/views/webhooks.py", line));
  assert.ok(!isExcused("apps/backend/apps/payments/api/checkouts.py", line));
});

test("excuses nothing that merely spells the brand out", () => {
  assert.ok(!isExcused("apps/web/src/app/page.tsx", "const title = 'Drively';"));
  assert.ok(!isExcused("apps/backend/apps/users/emails.py", 'subject="Reset hasła w Drively"'));
});

test("names one source file per app and every one of them exists", () => {
  assert.equal(SOURCE_FILES.length, 3);
  assert.deepEqual(
    SOURCE_FILES.map((file) => file.split("/")[1]).sort(),
    ["backend", "mobile", "web"],
  );
  for (const file of SOURCE_FILES) {
    // eslint-disable-next-line security/detect-non-literal-fs-filename -- the three paths come from the validator.
    assert.ok(fs.existsSync(path.join(repoRoot, file)), `${file} is missing`);
  }
});

test("the three files agree on the name and the slug", () => {
  const values = SOURCE_FILES.map((file) => readBrandValues(file));
  for (const value of values) {
    assert.ok(value.name, "BRAND_NAME is missing");
    assert.ok(value.slug, "BRAND_SLUG is missing");
    assert.deepEqual(value, values[0]);
  }
});

test("every exception still matches something, so none of them is a stale hole", () => {
  const { usedExceptions } = scan(LEGACY);
  const unused = EXCEPTIONS.map((exception, index) => ({ ...exception, index })).filter(
    (exception) => !usedExceptions.has(exception.index),
  );
  assert.deepEqual(
    unused.map((exception) => exception.reason),
    [],
  );
});

if (failures) {
  console.error(`${failures} brand guard test(s) failed`);
  process.exit(1);
}
console.log("All validate-brand tests passed");
