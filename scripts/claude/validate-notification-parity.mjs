#!/usr/bin/env node
// L26-HYG-15: cross-language parity between the backend notification registry
// and the two client mirrors of it.
//
// Both clients end their enum with `.catch('system')`, which is the right
// behaviour for a type added after the app shipped: a notification with an
// unknown type still renders instead of taking the whole list down. The cost is
// that a type the backend already sends, but the client never listed, is
// silently relabelled "Systemowe" with the settings cog next to it. Three of
// them lived that way (`instructor_proposal`, `instructor_proposal_response`,
// `chat_message`) and nothing failed anywhere: not the type-check, not pytest,
// not Jest, because no single language sees both sides.
//
// This validator is the place that does. It refuses to pass when the backend
// registry and a client mirror disagree in either direction.
//
// Usage:
//   node scripts/claude/validate-notification-parity.mjs [--json]
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const SOURCES = {
  backend: "apps/backend/apps/users/models/notifications.py",
  web: "apps/web/src/app/(dashboard)/powiadomienia/lib/schemas.ts",
  mobile: "apps/mobile/src/features/notifications/api.ts",
};

// A pattern that stops matching would turn this validator into a tautology that
// passes forever, so every extractor must find something.
function requireMatches(values, what, file) {
  if (!values.length) {
    throw new Error(`found no ${what} in ${file} - the extraction pattern stopped matching, fix the validator`);
  }
  return values;
}

/** The `KEY = "value", "Label"` members of the UserNotificationType choices. */
export function backendTypes(text, file = SOURCES.backend) {
  const start = text.indexOf("class UserNotificationType");
  if (start === -1) throw new Error(`no UserNotificationType in ${file}`);
  const end = text.indexOf("\nclass ", start + 1);
  const body = text.slice(start, end === -1 ? undefined : end);

  return requireMatches(
    [...body.matchAll(/^\s{4}[A-Z_]+ = \(?\s*\n?\s*"([a-z_]+)"/gm)].map((match) => match[1]),
    "notification types",
    file,
  );
}

/**
 * The members of a client `z.enum([...])` mirror.
 *
 * Anchored on `.enum([` rather than `z.enum([`, because the two clients format
 * it differently: web breaks the line after `z`, mobile does not. Anchoring on
 * the wrong one silently ran past this enum into the next schema in the file and
 * reported its members as drift.
 */
export function clientTypes(text, file) {
  const start = text.indexOf("notificationTypeSchema");
  if (start === -1) throw new Error(`no notificationTypeSchema in ${file}`);
  const open = text.indexOf(".enum([", start);
  if (open === -1) throw new Error(`no .enum([...]) after notificationTypeSchema in ${file}`);
  const close = text.indexOf("])", open);
  if (close === -1) throw new Error(`unterminated .enum([...]) after notificationTypeSchema in ${file}`);
  const body = text.slice(open, close);

  return requireMatches(
    [...body.matchAll(/'([a-z_]+)'/g)].map((match) => match[1]),
    "notification types",
    file,
  );
}

const missing = (expected, actual) => expected.filter((item) => !actual.includes(item));

export function validateNotificationParity({ root = process.cwd(), read } = {}) {
  const load = read ?? ((relative) => fs.readFileSync(path.join(root, relative), "utf8"));
  const errors = [];
  const text = Object.fromEntries(Object.entries(SOURCES).map(([name, relative]) => [name, load(relative)]));

  const backend = backendTypes(text.backend);

  for (const client of ["web", "mobile"]) {
    const mirror = clientTypes(text[client], SOURCES[client]);

    for (const type of missing(backend, mirror)) {
      errors.push(
        `${client}: the backend sends "${type}", the mirror does not list it, so .catch('system') relabels it (${SOURCES[client]})`,
      );
    }
    for (const type of missing(mirror, backend)) {
      errors.push(
        `${client}: the mirror lists "${type}", which the backend never sends - dead vocabulary (${SOURCES[client]})`,
      );
    }
  }

  return { errors, types: backend.length };
}

function main() {
  const json = process.argv.includes("--json");
  let result;
  try {
    result = validateNotificationParity({ root: process.cwd() });
  } catch (error) {
    console.error(`ERROR: ${error.message}`);
    process.exitCode = 1;
    return;
  }

  if (json) {
    console.log(JSON.stringify(result, null, 2));
  } else {
    for (const error of result.errors) console.error(`ERROR: ${error}`);
    console.log(`NOTIFICATION_PARITY types=${result.types} errors=${result.errors.length}`);
  }
  if (result.errors.length) process.exitCode = 1;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
