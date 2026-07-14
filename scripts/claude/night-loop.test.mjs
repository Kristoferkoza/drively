#!/usr/bin/env node
import assert from "node:assert/strict";
import {
  buildTaskPrompt,
  explainGithubFallbackRejection,
  inferCompletedOutcome,
  newPrNumbers,
  parseStructuredOutput,
  taskResultSchema,
  validateOutcome,
} from "./night-loop.mjs";

const prompt = buildTaskPrompt({
  capacity: 3,
  trainState: {
    openCount: 2,
    linear: true,
    errors: [],
    tip: { number: 2, stackId: "L26-X", slice: 1, totalSlices: 2, backlogStatus: "in-progress" },
  },
});
assert.match(prompt, /dokładnie jednego pełnego zadania/);
assert.match(prompt, /maksymalnie 3 nowych PR-ów/);
assert.match(prompt, /Nie rozpoczynaj drugiego zadania/);
assert.match(prompt, /Nie pobieraj pełnych body wszystkich PR-ów/);

assert.deepEqual(newPrNumbers([1, 2], [1, 2, 4, 3, 4]), [3, 4]);
assert.equal(taskResultSchema.properties.status.enum.includes("complete"), true);

const parsed = parseStructuredOutput(JSON.stringify({
  is_error: false,
  structured_output: {
    status: "complete",
    task_id: "L26-X",
    task_complete: true,
    prs_created: 2,
    pr_numbers: [3, 4],
    incomplete_reason: "",
    summary_pl: "Zadanie ukończone.",
  },
}));
assert.equal(parsed.task_complete, true);
assert.equal(parseStructuredOutput(JSON.stringify({ is_error: false, result: "Zadanie ukończone." })), null);
assert.equal(parseStructuredOutput(JSON.stringify({
  is_error: false,
  result: JSON.stringify(parsed),
})).task_id, "L26-X");

assert.equal(validateOutcome(parsed, [3, 4], 2), null);
assert.match(validateOutcome(parsed, [3, 4], 1), /przekroczył budżet/);
assert.match(validateOutcome({ ...parsed, pr_numbers: [3] }, [3, 4], 2), /nie zgadza się/);
assert.match(validateOutcome({
  ...parsed,
  status: "no_work",
  task_complete: false,
  prs_created: 1,
  pr_numbers: [3],
}, [3], 2), /no_work/);
assert.match(validateOutcome({ ...parsed, task_complete: false }, [3, 4], 2), /complete/);

const prBody = ({ slice, total = 3, status, next }) => `Stack-ID: L26-X
Slice: ${slice}/${total}
Base-branch: main
Depends-on: none
Backlog-status: ${status}
Next-slice: ${next}
Verification: passed`;
const afterOpenPrs = [
  { number: 3, body: prBody({ slice: 1, status: "in-progress", next: "Dodać API." }) },
  { number: 4, body: prBody({ slice: 2, status: "in-progress", next: "Dodać UI." }) },
  { number: 5, body: prBody({ slice: 3, status: "complete", next: "none" }) },
];
const inferred = inferCompletedOutcome({
  beforeState: { tip: null },
  afterState: {
    linear: true,
    tip: {
      number: 5,
      stackId: "L26-X",
      slice: 3,
      totalSlices: 3,
      backlogStatus: "complete",
      nextSlice: "none",
      verification: "passed",
    },
  },
  afterOpenPrs,
  created: [3, 4, 5],
  capacity: 20,
});
assert.equal(inferred.status, "complete");
assert.deepEqual(inferred.pr_numbers, [3, 4, 5]);
// Regression: Claude Code may return success without structured_output after all
// three PRs were created. GitHub metadata remains sufficient proof of completion.
assert.equal(parseStructuredOutput(JSON.stringify({
  type: "result",
  subtype: "success",
  is_error: false,
  result: "Zadanie zostało ukończone w trzech PR-ach.",
})), null);
assert.equal(inferCompletedOutcome({
  beforeState: { tip: null },
  afterState: {
    linear: true,
    tip: {
      number: 5,
      stackId: "L26-X",
      slice: 3,
      totalSlices: 3,
      backlogStatus: "complete",
      nextSlice: "none",
      verification: "passed",
    },
  },
  afterOpenPrs,
  created: [3, 4],
  capacity: 20,
}), null);
assert.equal(inferCompletedOutcome({
  beforeState: { tip: null },
  afterState: {
    linear: true,
    tip: {
      number: 5,
      stackId: "L26-X",
      slice: 3,
      totalSlices: 3,
      backlogStatus: "in-progress",
      nextSlice: "Dokończyć.",
      verification: "passed",
    },
  },
  afterOpenPrs,
  created: [3, 4, 5],
  capacity: 20,
}), null);

const continuationPrs = [
  { number: 4, body: prBody({ slice: 2, status: "in-progress", next: "Dodać UI." }) },
  { number: 5, body: prBody({ slice: 3, status: "complete", next: "none" }) },
];
assert.equal(inferCompletedOutcome({
  beforeState: {
    tip: {
      stackId: "L26-X",
      slice: 1,
      totalSlices: 3,
      backlogStatus: "in-progress",
    },
  },
  afterState: {
    linear: true,
    tip: {
      number: 5,
      stackId: "L26-X",
      slice: 3,
      totalSlices: 3,
      backlogStatus: "complete",
      nextSlice: "none",
      verification: "passed",
    },
  },
  afterOpenPrs: continuationPrs,
  created: [4, 5],
  capacity: 20,
}).status, "complete");

assert.match(explainGithubFallbackRejection({
  afterState: {
    tip: {
      number: 58,
      backlogStatus: "complete",
      verification: "blocked",
      slice: 1,
      totalSlices: 1,
      nextSlice: "none",
    },
  },
  created: [58],
}), /PR #58 ma Verification: blocked/);

console.log("Night loop tests OK");
