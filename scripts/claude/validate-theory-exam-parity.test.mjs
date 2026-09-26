#!/usr/bin/env node
import { validateTheoryExamParity } from "./validate-theory-exam-parity.mjs";

let failed = 0;
function check(name, ok, detail = "") {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${ok ? "" : ` ${detail}`}`);
  if (!ok) failed += 1;
}

const vectors = (results) =>
  JSON.stringify({ rules: {}, questionSeconds: {}, maxScore: 74, results });
const READS = "exam_parity_vectors.json";
const BOTH = [
  { name: "pass", passed: true },
  { name: "fail", passed: false },
];

const good = validateTheoryExamParity({
  vectors: vectors(BOTH),
  backendTest: `path / "${READS}"`,
  mobileTest: `join(__dirname, '${READS}')`,
});
check("vectors read by both suites pass", good.ok, good.errors.join());

const unread = validateTheoryExamParity({
  vectors: vectors(BOTH),
  backendTest: `path / "${READS}"`,
  mobileTest: "const RULES = { passScore: 68 };",
});
check("a suite that stops reading the vectors fails", !unread.ok);

const onlyPassing = validateTheoryExamParity({
  vectors: vectors([{ name: "pass", passed: true }]),
  backendTest: READS,
  mobileTest: READS,
});
check("vectors without a failing attempt fail", !onlyPassing.ok);

const broken = validateTheoryExamParity({
  vectors: "{",
  backendTest: READS,
  mobileTest: READS,
});
check("broken JSON fails", !broken.ok);

if (failed > 0) {
  console.error(`${failed} check(s) failed`);
  process.exit(1);
}
console.log("all checks passed");
