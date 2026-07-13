#!/usr/bin/env node
import assert from "node:assert/strict";
import { buildTrainState, parseStackMetadata } from "./get-agent-train-state.mjs";

const body = `Stack-ID: L26-TEST-01
Slice: 2/3
Base-branch: claude/l26-test-01/01-api
Depends-on: 101
Backlog-status: in-progress
Next-slice: Dodać interfejs.
Verification: passed`;

assert.deepEqual(parseStackMetadata(body), {
  stackId: "L26-TEST-01",
  slice: 2,
  totalSlices: 3,
  backlogStatus: "in-progress",
  nextSlice: "Dodać interfejs.",
  verification: "passed",
});

const linear = buildTrainState([
  { number: 101, title: "API", headRefName: "claude/l26-test-01/01-api", baseRefName: "main", body, isDraft: false, url: "https://example/101" },
  { number: 102, title: "UI", headRefName: "claude/l26-test-01/02-ui", baseRefName: "claude/l26-test-01/01-api", body, isDraft: false, url: "https://example/102" },
]);
assert.equal(linear.linear, true);
assert.equal(linear.tip.number, 102);
assert.equal(linear.tip.stackId, "L26-TEST-01");
assert.equal(linear.train.length, 2);

const sibling = buildTrainState([
  { number: 101, headRefName: "claude/a/01", baseRefName: "main", body },
  { number: 102, headRefName: "claude/a/02", baseRefName: "claude/a/01", body },
  { number: 103, headRefName: "claude/b/01", baseRefName: "claude/a/01", body },
]);
assert.equal(sibling.linear, false);
assert.match(sibling.errors.join(" "), /sibling branches/);

console.log("Agent train state tests OK");
