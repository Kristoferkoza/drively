#!/usr/bin/env node
// STD-46: one wire status, one word and one tone on both clients.
//
// Web and mobile each keep their own label map per status enum, in two
// languages of file that no type-check compares. `SUSPENDED` read "Zawieszony"
// on the course card and "Wstrzymany" on the learner's card of the same
// person, and nothing failed. This validator reads the named maps on both
// sides and refuses a key they share whose label or tone differs.
//
// Web is the reference (root CLAUDE.md, sources of truth). A drift the owner
// has already queued lives in EXCEPTIONS with the row that owns it, and an
// exception that stopped drifting is reported so the list cannot go stale.
//
// Usage:
//   node scripts/claude/validate-status-label-parity.mjs [--json]
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

/** A named map on each side; keys are compared case-insensitively because lessons are lower-case on the wire. */
export const PAIRS = [
  {
    name: "course-status",
    web: { file: "apps/web/src/lib/status/courses.ts", map: "COURSE_STATUS" },
    mobile: { file: "apps/mobile/src/features/courses/status.ts", map: "COURSE_STATUS" },
  },
  {
    name: "student-status",
    web: { file: "apps/web/src/lib/status/courses.ts", map: "COURSE_STATUS" },
    mobile: { file: "apps/mobile/src/features/students/status.ts", map: "STUDENT_STATUS" },
  },
  {
    name: "lesson-status",
    web: { file: "apps/web/src/lib/status/lessons.ts", map: "LESSON_STATUS" },
    mobile: { file: "apps/mobile/src/features/lessons/status.ts", map: "STATUS_BADGES" },
  },
  {
    name: "vehicle-status",
    web: { file: "apps/web/src/lib/status/vehicles.ts", map: "VEHICLE_STATUS" },
    mobile: { file: "apps/mobile/src/features/vehicles/status.ts", map: "VEHICLE_STATUS" },
  },
  {
    name: "document-status",
    web: { file: "apps/web/src/lib/status/documents.ts", map: "DOCUMENT_STATUS" },
    mobile: { file: "apps/mobile/src/features/courses/readiness.ts", map: "DOCUMENT_STATUS" },
  },
  {
    name: "checkout-session-status",
    web: { file: "apps/web/src/lib/payments/labels/checkout-sessions.ts", map: "PAYMENT_CHECKOUT_STATUS" },
    mobile: { file: "apps/mobile/src/features/payments/presentation.ts", map: "STATUS" },
  },
  {
    name: "complaint-status",
    web: { file: "apps/web/src/lib/payments/labels/complaints.ts", map: "PAYMENT_COMPLAINT_STATUS" },
    mobile: { file: "apps/mobile/src/features/payments/presentation.ts", map: "COMPLAINT_STATUS" },
  },
  {
    name: "subscription-status",
    web: { file: "apps/web/src/lib/payments/labels/subscriptions.ts", map: "paymentSubscriptionStatusLabels" },
    mobile: { file: "apps/mobile/src/features/payments/presentation.ts", map: "SUBSCRIPTION_STATUS" },
  },
];

/** Drift the owner has queued: `pair:KEY` with the backlog row that closes it. */
export const EXCEPTIONS = {
  "document-status:MISSING": "DEBT-09: mobile takes the web tones for readiness",
  "document-status:NEEDS_CORRECTION": "DEBT-09: mobile takes the web tones for readiness",
  "document-status:REJECTED": "DEBT-09: mobile takes the web label for readiness",
  "checkout-session-status:PENDING": "DEBT-09: mobile takes the web labels for payment sessions",
  "checkout-session-status:REQUIRES_ACTION": "DEBT-09: mobile takes the web labels and tones for payment sessions",
  "checkout-session-status:SUCCEEDED": "DEBT-09: mobile takes the web labels for payment sessions",
  "checkout-session-status:FAILED": "DEBT-09: mobile takes the web labels for payment sessions",
  "checkout-session-status:CANCELLED": "DEBT-09: mobile takes the web labels and tones for payment sessions",
  "checkout-session-status:EXPIRED": "DEBT-09: mobile takes the web labels and tones for payment sessions",
  "complaint-status:NEW": "DEBT-09: mobile takes the web label for complaints",
};

// A pattern that stops matching would turn this validator into a tautology that
// passes forever, so every extractor must find something.
function requireMatches(values, what, file) {
  if (!Object.keys(values).length) {
    throw new Error(`found no ${what} in ${file} - the extraction pattern stopped matching, fix the validator`);
  }
  return values;
}

/**
 * The entries of `const NAME: Record<...> = { KEY: { label: '...', variant: '...' }, ... }`,
 * or of a label-only map `const NAME = { KEY: '...', ... }`. The tone key is
 * `variant` on web and on most of mobile, `tone` on the rest.
 */
export function statusMap(text, name, file) {
  const declaration = new RegExp(`(?:^|\\n)(?:export )?const ${name}\\b[^=]*=\\s*\\{`);
  const match = declaration.exec(text);
  if (!match) throw new Error(`no map named ${name} in ${file}`);
  const start = match.index + match[0].length;
  let depth = 1;
  let end = start;
  while (end < text.length && depth > 0) {
    if (text[end] === "{") depth += 1;
    else if (text[end] === "}") depth -= 1;
    end += 1;
  }
  const body = text.slice(start, end - 1);

  const entries = {};
  for (const entry of body.matchAll(/(?:^|\n)\s*([A-Za-z_]+):\s*(\{[^}]*\}|'[^']*')/g)) {
    const [, key, value] = entry;
    if (value.startsWith("'")) {
      entries[key.toUpperCase()] = { label: value.slice(1, -1) };
      continue;
    }
    const label = /label:\s*'([^']*)'/.exec(value);
    const tone = /(?:variant|tone):\s*'([^']*)'/.exec(value);
    if (!label) continue;
    entries[key.toUpperCase()] = { label: label[1], ...(tone ? { tone: tone[1] } : {}) };
  }
  return requireMatches(entries, `status labels in ${name}`, file);
}

export function validateStatusLabelParity({ root = process.cwd(), read, pairs = PAIRS, exceptions = EXCEPTIONS } = {}) {
  const load = read ?? ((relative) => fs.readFileSync(path.join(root, relative), "utf8"));
  const errors = [];
  const drifting = new Set();
  let keys = 0;

  for (const pair of pairs) {
    const web = statusMap(load(pair.web.file), pair.web.map, pair.web.file);
    const mobile = statusMap(load(pair.mobile.file), pair.mobile.map, pair.mobile.file);
    const shared = Object.keys(web).filter((key) => key in mobile);
    if (!shared.length) {
      throw new Error(`${pair.name}: the two maps share no key, so there is nothing to compare - fix the pair`);
    }
    keys += shared.length;

    for (const key of shared) {
      const drift = [];
      if (web[key].label !== mobile[key].label) {
        drift.push(`label "${web[key].label}" on web, "${mobile[key].label}" on mobile`);
      }
      if (web[key].tone && mobile[key].tone && web[key].tone !== mobile[key].tone) {
        drift.push(`tone "${web[key].tone}" on web, "${mobile[key].tone}" on mobile`);
      }
      if (!drift.length) continue;
      const id = `${pair.name}:${key}`;
      drifting.add(id);
      if (id in exceptions) continue;
      errors.push(`${id}: ${drift.join("; ")} (${pair.web.file} vs ${pair.mobile.file})`);
    }
  }

  for (const id of Object.keys(exceptions)) {
    if (!drifting.has(id)) errors.push(`${id} is listed as a known drift but the two sides agree now, drop the exception`);
  }

  return { errors, pairs: pairs.length, keys };
}

function main() {
  const json = process.argv.includes("--json");
  let result;
  try {
    result = validateStatusLabelParity({ root: process.cwd() });
  } catch (error) {
    console.error(`ERROR: ${error.message}`);
    process.exitCode = 1;
    return;
  }

  if (json) {
    console.log(JSON.stringify(result, null, 2));
  } else {
    for (const error of result.errors) console.error(`ERROR: ${error}`);
    console.log(`STATUS_LABEL_PARITY pairs=${result.pairs} keys=${result.keys} errors=${result.errors.length}`);
  }
  if (result.errors.length) process.exitCode = 1;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
