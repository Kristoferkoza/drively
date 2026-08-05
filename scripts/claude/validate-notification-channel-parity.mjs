#!/usr/bin/env node
// L26-KOM-04: the two preferences screens must offer the same delivery channels.
//
// `validate-notification-parity.mjs` next door compares notification *types*.
// This is the other axis: the *channels* a user may switch on. They drifted for
// three weeks and nothing noticed, because each platform was internally
// consistent. L26-KOM-02 removed the SMS and push switches from web and pinned
// it with an e2e; mobile kept all three and described push as "the fastest
// channel, reminders land on your screen". Nothing drains push: there is no
// device token on the backend and no PUSH processor in the delivery queue, so
// the promise was to a channel that does not exist.
//
// A test inside one app cannot see this, which is why it lives here.
//
// Usage:
//   node scripts/claude/validate-notification-channel-parity.mjs [--json]
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const SOURCES = {
  backend: "apps/backend/apps/users/models/notifications.py",
  web: "apps/web/src/app/(dashboard)/profil/preferencje/lib/constants.ts",
  mobile: "apps/mobile/src/features/account/notificationChannels.ts",
};

// A pattern that stops matching would turn this validator into a tautology that
// passes forever, so every extractor must find something.
function requireMatches(values, what, file) {
  if (!values.length) {
    throw new Error(
      `found no ${what} in ${file} - the extraction pattern stopped matching, fix the validator`,
    );
  }
  return values;
}

/**
 * The array literal assigned to `name`, from `[` to its matching `]`.
 *
 * Anchored on the `=`, not on the name: web annotates the constant as
 * `CHANNEL_ROWS: ToggleRowConfig[]`, so the first bracket after the name belongs
 * to the *type* and the extractor read an empty array from it.
 */
function arrayBody(text, name, file) {
  const start = text.indexOf(name);
  if (start === -1) throw new Error(`no ${name} in ${file}`);
  const assign = text.indexOf("=", start);
  if (assign === -1) throw new Error(`no assignment after ${name} in ${file}`);
  const open = text.indexOf("[", assign);
  if (open === -1) throw new Error(`no array after ${name} in ${file}`);

  let depth = 0;
  for (let i = open; i < text.length; i += 1) {
    if (text[i] === "[") depth += 1;
    else if (text[i] === "]") {
      depth -= 1;
      if (depth === 0) return text.slice(open, i);
    }
  }
  throw new Error(`unterminated array after ${name} in ${file}`);
}

/**
 * The `key:` of every row a preferences screen renders.
 *
 * Both apps describe a channel as an object with a `key`, and both use that key
 * verbatim as the API field, which is what makes the two lists comparable at all.
 */
export function offeredChannels(text, name, file) {
  const body = arrayBody(text, name, file);
  // `[a-zA-Z_]`, not `[a-zA-Z]`: backend channel values are snake_case, so a key
  // with an underscore would otherwise be skipped in silence and read as absent
  // from both screens, which is the one answer this validator must never give.
  return requireMatches(
    [...body.matchAll(/\bkey:\s*'([a-zA-Z_]+)'/g)].map((match) => match[1]),
    "channel keys",
    file,
  );
}

/** The members of `UserNotificationDeliveryChannel`. */
export function backendChannels(text, file = SOURCES.backend) {
  const start = text.indexOf("class UserNotificationDeliveryChannel");
  if (start === -1) throw new Error(`no UserNotificationDeliveryChannel in ${file}`);
  const end = text.indexOf("\nclass ", start + 1);
  const body = text.slice(start, end === -1 ? undefined : end);

  return requireMatches(
    [...body.matchAll(/^\s{4}[A-Z_]+ = "([a-z_]+)"/gm)].map((match) => match[1]),
    "delivery channels",
    file,
  );
}

const missing = (expected, actual) => expected.filter((item) => !actual.includes(item));

export function validateChannelParity({ root = process.cwd(), read } = {}) {
  const load = read ?? ((relative) => fs.readFileSync(path.join(root, relative), "utf8"));
  const errors = [];
  const text = Object.fromEntries(
    Object.entries(SOURCES).map(([name, relative]) => [name, load(relative)]),
  );

  const web = offeredChannels(text.web, "CHANNEL_ROWS", SOURCES.web);
  const mobile = offeredChannels(text.mobile, "NOTIFICATION_CHANNELS", SOURCES.mobile);
  const backend = backendChannels(text.backend);

  // Named, never counted: "expected 1, got 3" does not tell the next reader which
  // promise came back, and coming back is exactly what this class of defect does.
  for (const channel of missing(web, mobile)) {
    errors.push(`mobile offers no "${channel}", web does (${SOURCES.mobile})`);
  }
  for (const channel of missing(mobile, web)) {
    errors.push(`mobile offers "${channel}", web does not (${SOURCES.mobile})`);
  }

  // Both screens agreeing on a channel the pipeline has never heard of would be
  // parity without correctness, so the backend enum is the floor under the pair.
  for (const channel of missing([...new Set([...web, ...mobile])], backend)) {
    errors.push(
      `"${channel}" is offered to users but is not a delivery channel the backend knows (${SOURCES.backend})`,
    );
  }

  return { errors, web, mobile, backend };
}

function main() {
  const json = process.argv.includes("--json");
  let result;
  try {
    result = validateChannelParity({ root: process.cwd() });
  } catch (error) {
    console.error(`ERROR: ${error.message}`);
    process.exitCode = 1;
    return;
  }

  if (json) {
    console.log(JSON.stringify(result, null, 2));
  } else {
    for (const error of result.errors) console.error(`ERROR: ${error}`);
    console.log(
      `CHANNEL_PARITY offered=${result.web.join(",")} errors=${result.errors.length}`,
    );
  }
  if (result.errors.length) process.exitCode = 1;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
