#!/usr/bin/env node
import { validateNotificationParity } from "./validate-notification-parity.mjs";

// Stand-ins shaped like the real sources, small enough to mutate one fact at a
// time. That is the only way to know the validator fails for the reason claimed
// rather than by accident.
const BASE = {
  backend: `
class UserNotificationType(models.TextChoices):
    """Supported categories for in-app notifications."""

    LESSON_REMINDER = "lesson_reminder", "Przypomnienie o jeździe"
    INSTRUCTOR_PROPOSAL_RESPONSE = (
        "instructor_proposal_response",
        "Odpowiedź na propozycję instruktora",
    )
    CHAT_MESSAGE = "chat_message", "Nowa wiadomość"
    SYSTEM = "system", "Systemowe"


class UserNotificationPriority(models.TextChoices):
    LOW = "low", "Niski"
`,
  // Web breaks the line after \`z\`, mobile does not; both spellings have to
  // parse, and each file has a second enum after this one that must not leak in.
  web: `
const notificationTypeSchema = z
    .enum([
        'lesson_reminder',
        'instructor_proposal_response',
        'chat_message',
        'system',
    ])
    .catch('system');

const notificationPrioritySchema = z.enum(['low', 'medium', 'high']);
`,
  mobile: `
export const notificationTypeSchema = z.enum([
        'lesson_reminder',
        'instructor_proposal_response',
        'chat_message',
        'system',
    ])
    .catch('system');

export const notificationStatusSchema = z.enum(['success', 'warning']);
`,
};

const run = (overrides = {}) => {
  const sources = { ...BASE, ...overrides };
  return validateNotificationParity({
    read: (relative) => {
      if (relative.includes("apps/backend")) return sources.backend;
      if (relative.includes("apps/web")) return sources.web;
      if (relative.includes("apps/mobile")) return sources.mobile;
      throw new Error(`unexpected source ${relative}`);
    },
  });
};

let failed = 0;

const cases = [
  {
    name: "matching registries report no drift",
    overrides: {},
    expect: (result) => result.errors.length === 0 && result.types === 4,
  },
  {
    name: "a type the mirror never listed is reported",
    overrides: { mobile: BASE.mobile.replace("        'chat_message',\n", "") },
    expect: (result) =>
      result.errors.length === 1 &&
      result.errors[0].includes("chat_message") &&
      result.errors[0].startsWith("mobile:"),
  },
  {
    name: "a mirror naming something the backend never sends is reported",
    overrides: { web: BASE.web.replace("        'system',\n", "        'system',\n        'invented_type',\n") },
    expect: (result) =>
      result.errors.length === 1 && result.errors[0].includes("invented_type"),
  },
  {
    name: "the multi-line member spelling is read, not skipped",
    overrides: {
      mobile: BASE.mobile.replace("        'instructor_proposal_response',\n", ""),
    },
    expect: (result) =>
      result.errors.length === 1 &&
      result.errors[0].includes("instructor_proposal_response"),
  },
  {
    name: "the enum that follows the mirror does not leak into it",
    // Its members ('success', 'warning') would read as invented types.
    overrides: {},
    expect: (result) => !result.errors.some((error) => error.includes("success")),
  },
];

for (const testCase of cases) {
  const result = run(testCase.overrides);
  if (testCase.expect(result)) {
    console.log(`PASS ${testCase.name}`);
  } else {
    console.log(`FAIL ${testCase.name}`);
    console.log(`  errors: ${JSON.stringify(result.errors)}`);
    failed += 1;
  }
}

// A validator whose extractors stopped matching must fail loudly instead of
// reporting a clean run over nothing.
for (const [name, overrides] of [
  ["backend registry", { backend: "# renamed away\n" }],
  ["web mirror", { web: "// renamed away\n" }],
  ["mobile mirror", { mobile: "// renamed away\n" }],
]) {
  let threw = false;
  try {
    run(overrides);
  } catch {
    threw = true;
  }
  if (threw) console.log(`PASS an unreadable ${name} throws instead of passing vacuously`);
  else {
    console.log(`FAIL an unreadable ${name} passed vacuously`);
    failed += 1;
  }
}

if (failed) {
  console.error(`${failed} notification-parity test(s) failed`);
  process.exit(1);
}
console.log("All notification-parity tests passed");
