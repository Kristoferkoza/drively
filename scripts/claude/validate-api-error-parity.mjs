#!/usr/bin/env node
// The web and the mobile app read an API refusal the same way: the same keys
// carry the sentence, in the same order, and a rate limit becomes the same
// Polish sentence. The mobile copy used to read values in whatever order the
// body listed them, so a body starting with `codes` put a raw code on screen.
//
// A test inside one app cannot see the other, which is why this lives here.
//
// Usage:
//   node scripts/claude/validate-api-error-parity.mjs [--json]
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const SOURCES = {
  web: "apps/web/src/lib/api-errors.ts",
  mobile: "apps/mobile/src/lib/api/errorBody.ts",
};

/** The string literals of the array assigned to ERROR_BODY_KEYS, in order. */
export function extractErrorBodyKeys(text, file) {
  const match = /ERROR_BODY_KEYS\s*=\s*\[([^\]]*)\]/.exec(text);
  if (!match) throw new Error(`no ERROR_BODY_KEYS array in ${file}`);
  const keys = [...match[1].matchAll(/'([^']+)'|"([^"]+)"/g)].map(
    (literal) => literal[1] ?? literal[2],
  );
  // A pattern that stops matching would pass forever on nothing.
  if (!keys.length) throw new Error(`ERROR_BODY_KEYS in ${file} is empty`);
  return keys;
}

/** The sentence assigned to TOO_MANY_REQUESTS_MESSAGE. */
export function extractThrottleMessage(text, file) {
  const match = /TOO_MANY_REQUESTS_MESSAGE\s*=\s*(?:'([^']+)'|"([^"]+)")/.exec(
    text,
  );
  if (!match) throw new Error(`no TOO_MANY_REQUESTS_MESSAGE in ${file}`);
  return match[1] ?? match[2];
}

export function validateApiErrorParity({ web, mobile }) {
  const errors = [];
  const webKeys = extractErrorBodyKeys(web, SOURCES.web);
  const mobileKeys = extractErrorBodyKeys(mobile, SOURCES.mobile);
  if (webKeys.join(",") !== mobileKeys.join(",")) {
    errors.push(
      `error body keys differ: web [${webKeys.join(", ")}], mobile [${mobileKeys.join(", ")}]`,
    );
  }

  const webThrottle = extractThrottleMessage(web, SOURCES.web);
  const mobileThrottle = extractThrottleMessage(mobile, SOURCES.mobile);
  if (webThrottle !== mobileThrottle) {
    errors.push(
      `rate limit sentence differs: web "${webThrottle}", mobile "${mobileThrottle}"`,
    );
  }

  return { ok: errors.length === 0, errors, keys: webKeys };
}

function main() {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
  const read = (file) => fs.readFileSync(path.join(root, file), "utf8");
  const result = validateApiErrorParity({
    web: read(SOURCES.web),
    mobile: read(SOURCES.mobile),
  });

  if (process.argv.includes("--json")) {
    console.log(JSON.stringify(result));
  } else if (result.ok) {
    console.log(`API error parity OK (${result.keys.length} keys)`);
  } else {
    for (const error of result.errors) console.error(error);
  }
  process.exitCode = result.ok ? 0 : 1;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  main();
}
