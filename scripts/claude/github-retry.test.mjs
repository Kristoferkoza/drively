#!/usr/bin/env node
import assert from "node:assert/strict";
import { isTransientGithubFailure, withGithubRetry } from "./github-retry.mjs";

assert.equal(isTransientGithubFailure({ stderr: "error connecting to api.github.com" }), true);
assert.equal(isTransientGithubFailure({ stderr: "HTTP 401: Bad credentials" }), false);

let calls = 0;
const retries = [];
const recovered = withGithubRetry(() => {
  calls += 1;
  if (calls < 3) return { status: 1, stderr: "connection reset by peer" };
  return { status: 0, stdout: "[]" };
}, {
  delays: [1, 2, 3],
  wait: () => {},
  onRetry: (event) => retries.push(event),
});
assert.equal(recovered.status, 0);
assert.equal(calls, 3);
assert.deepEqual(retries.map((event) => event.delay), [1, 2]);

calls = 0;
const authFailure = withGithubRetry(() => {
  calls += 1;
  return { status: 1, stderr: "HTTP 401: Bad credentials" };
}, { wait: () => {} });
assert.equal(authFailure.status, 1);
assert.equal(calls, 1);

console.log("GitHub retry tests OK");
