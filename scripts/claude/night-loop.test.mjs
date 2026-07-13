#!/usr/bin/env node
import assert from "node:assert/strict";
import {
  buildTaskPrompt,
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
assert.throws(() => parseStructuredOutput(JSON.stringify({ is_error: false })), /no structured_output/);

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

console.log("Night loop tests OK");
