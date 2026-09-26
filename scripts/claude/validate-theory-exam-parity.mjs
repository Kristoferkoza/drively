#!/usr/bin/env node
// The phone scores an offline mock exam with its own copy of the backend's
// timing and pass rules, because offline there is no server to ask. One vectors
// file pins both copies; this checks that both test suites still read it and
// that it still names a passing and a failing attempt.
//
// Usage:
//   node scripts/claude/validate-theory-exam-parity.mjs [--json]
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const VECTORS_NAME = "exam_parity_vectors.json";

const SOURCES = {
  vectors: `apps/backend/tests/theory/${VECTORS_NAME}`,
  backendTest: "apps/backend/tests/theory/test_exam_parity_vectors.py",
  mobileTest: "apps/mobile/src/features/theory/offline/examParity.test.ts",
};

export function validateTheoryExamParity({ vectors, backendTest, mobileTest }) {
  const errors = [];

  let parsed = null;
  try {
    parsed = JSON.parse(vectors);
  } catch (error) {
    errors.push(`${SOURCES.vectors} is not valid JSON: ${error.message}`);
  }

  if (parsed) {
    for (const key of ["rules", "questionSeconds", "maxScore", "results"]) {
      if (!(key in parsed)) errors.push(`${SOURCES.vectors} has no "${key}"`);
    }
    const results = Array.isArray(parsed.results) ? parsed.results : [];
    if (!results.some((result) => result.passed === true)) {
      errors.push(`${SOURCES.vectors} has no passing attempt`);
    }
    if (!results.some((result) => result.passed === false)) {
      errors.push(`${SOURCES.vectors} has no failing attempt`);
    }
  }

  for (const [name, text] of [
    [SOURCES.backendTest, backendTest],
    [SOURCES.mobileTest, mobileTest],
  ]) {
    if (!text.includes(VECTORS_NAME)) {
      errors.push(`${name} no longer reads ${VECTORS_NAME}`);
    }
  }

  return { ok: errors.length === 0, errors };
}

function main() {
  const root = path.resolve(
    path.dirname(fileURLToPath(import.meta.url)),
    "..",
    "..",
  );
  const read = (file) => fs.readFileSync(path.join(root, file), "utf8");
  const result = validateTheoryExamParity({
    vectors: read(SOURCES.vectors),
    backendTest: read(SOURCES.backendTest),
    mobileTest: read(SOURCES.mobileTest),
  });

  if (process.argv.includes("--json")) {
    console.log(JSON.stringify(result));
  } else if (result.ok) {
    console.log("Theory exam parity OK");
  } else {
    for (const error of result.errors) console.error(error);
  }
  process.exitCode = result.ok ? 0 : 1;
}

if (
  process.argv[1] &&
  fileURLToPath(import.meta.url) === path.resolve(process.argv[1])
) {
  main();
}
