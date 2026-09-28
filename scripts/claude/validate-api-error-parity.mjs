#!/usr/bin/env node
// Web and mobile read an API refusal the same way: the same keys in the same order, and the
// same Polish sentence for a rate limit; neither app's tests can see the other.
// Usage: node scripts/claude/validate-api-error-parity.mjs [--json]
import { readRepoFile, runValidator } from "./validator-cli.mjs";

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

runValidator(
  import.meta.url,
  () => validateApiErrorParity({ web: readRepoFile(SOURCES.web), mobile: readRepoFile(SOURCES.mobile) }),
  (result) => `API_ERROR_PARITY keys=${result.keys.length} errors=${result.errors.length}`,
);
