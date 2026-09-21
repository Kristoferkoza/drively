#!/usr/bin/env node
import {
  extractErrorBodyKeys,
  validateApiErrorParity,
} from "./validate-api-error-parity.mjs";

let failed = 0;
function check(name, ok, detail = "") {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${ok ? "" : ` ${detail}`}`);
  if (!ok) failed += 1;
}

const source = (keys, message) => `
const ERROR_BODY_KEYS = [
${keys.map((key) => `    '${key}',`).join("\n")}
] as const;

const TOO_MANY_REQUESTS_MESSAGE = '${message}';
`;

const KEYS = ["detail", "message", "fields", "nonFieldErrors", "conflicts"];
const MESSAGE = "Za dużo zapytań w krótkim czasie.";

const same = validateApiErrorParity({
  web: source(KEYS, MESSAGE),
  mobile: source(KEYS, MESSAGE),
});
check("identical key order and sentence pass", same.ok, same.errors.join("; "));

const reordered = validateApiErrorParity({
  web: source(KEYS, MESSAGE),
  mobile: source(["message", "detail", ...KEYS.slice(2)], MESSAGE),
});
check("a different key order fails", !reordered.ok);

const reworded = validateApiErrorParity({
  web: source(KEYS, MESSAGE),
  mobile: source(KEYS, "Za dużo prób."),
});
check("a different rate limit sentence fails", !reworded.ok);

let threw = false;
try {
  extractErrorBodyKeys("const somethingElse = [];", "fixture.ts");
} catch {
  threw = true;
}
check("a missing key list is an error, not a pass", threw);

process.exitCode = failed ? 1 : 0;
