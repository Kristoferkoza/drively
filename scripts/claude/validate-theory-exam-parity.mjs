#!/usr/bin/env node
// The phone scores an offline mock exam with its own copy of the backend's rules; one vectors
// file pins both copies, and this checks both suites read it and it holds a pass and a fail.
// Usage: node scripts/claude/validate-theory-exam-parity.mjs [--json]
import { readRepoFile, runValidator } from "./validator-cli.mjs";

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

runValidator(
  import.meta.url,
  () => validateTheoryExamParity({
    vectors: readRepoFile(SOURCES.vectors),
    backendTest: readRepoFile(SOURCES.backendTest),
    mobileTest: readRepoFile(SOURCES.mobileTest),
  }),
  (result) => `THEORY_EXAM_PARITY errors=${result.errors.length}`,
);
