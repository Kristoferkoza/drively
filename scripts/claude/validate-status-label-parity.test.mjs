#!/usr/bin/env node
import { statusMap, validateStatusLabelParity } from "./validate-status-label-parity.mjs";

// Stand-ins shaped like the real maps, small enough to mutate one fact at a
// time: the multi-line web entry, the label-only map and the `tone` spelling
// all have to parse, because a map the extractor skips passes vacuously.
const BASE = {
  web: `
const COURSE_STATUS: Record<CourseStatus, StatusPresentation> = {
    ACTIVE: { label: 'Aktywny', variant: 'success' },
    SUSPENDED: {
        label: 'Zawieszony',
        variant: 'warning',
    },
    INACTIVE: { label: 'Zakończony', variant: 'default' },
};

export const paymentSubscriptionStatusLabels = {
    ACTIVE: 'Aktywna',
    PAST_DUE: 'Wymaga płatności',
} as const satisfies Record<string, string>;
`,
  mobile: `
export const COURSE_STATUS: Record<CourseStatus, { label: string; tone: Tone }> = {
    ACTIVE: { label: 'Aktywny', tone: 'success' },
    SUSPENDED: { label: 'Zawieszony', tone: 'warning' },
    INACTIVE: { label: 'Zakończony', tone: 'default' },
};

const SUBSCRIPTION_STATUS: Record<string, PaymentPresentation> = {
    ACTIVE: { label: 'Aktywna', variant: 'success' },
    PAST_DUE: { label: 'Wymaga płatności', variant: 'warning' },
};
`,
};

const PAIRS = [
  {
    name: "course-status",
    web: { file: "web.ts", map: "COURSE_STATUS" },
    mobile: { file: "mobile.ts", map: "COURSE_STATUS" },
  },
  {
    name: "subscription-status",
    web: { file: "web.ts", map: "paymentSubscriptionStatusLabels" },
    mobile: { file: "mobile.ts", map: "SUBSCRIPTION_STATUS" },
  },
];

const run = (overrides = {}, exceptions = {}) => {
  const sources = { ...BASE, ...overrides };
  return validateStatusLabelParity({
    read: (relative) => sources[relative.replace(".ts", "")],
    pairs: PAIRS,
    exceptions,
  });
};

let failed = 0;
const check = (name, condition, detail = "") => {
  if (condition) console.log(`PASS ${name}`);
  else {
    console.log(`FAIL ${name}${detail ? `: ${detail}` : ""}`);
    failed += 1;
  }
};

const clean = run();
check("matching maps report no drift", clean.errors.length === 0 && clean.pairs === 2 && clean.keys === 5, JSON.stringify(clean));

const label = run({ mobile: BASE.mobile.replace("'Zawieszony', tone: 'warning'", "'Wstrzymany', tone: 'warning'") });
check(
  "a label that differs is reported with both wordings",
  label.errors.length === 1 && label.errors[0].startsWith("course-status:SUSPENDED") && label.errors[0].includes("Wstrzymany"),
  JSON.stringify(label.errors),
);

const tone = run({ mobile: BASE.mobile.replace("'Zakończony', tone: 'default'", "'Zakończony', tone: 'secondary'") });
check(
  "a tone that differs is reported, whether spelled variant or tone",
  tone.errors.length === 1 && tone.errors[0].includes("course-status:INACTIVE") && tone.errors[0].includes("secondary"),
  JSON.stringify(tone.errors),
);

const labelOnly = run({ web: BASE.web.replace("PAST_DUE: 'Wymaga płatności'", "PAST_DUE: 'Zaległa'") });
check(
  "a label-only map is compared on its label and never on a tone it lacks",
  labelOnly.errors.length === 1 && labelOnly.errors[0].includes("subscription-status:PAST_DUE"),
  JSON.stringify(labelOnly.errors),
);

const excused = run(
  { mobile: BASE.mobile.replace("'Zawieszony', tone: 'warning'", "'Wstrzymany', tone: 'warning'") },
  { "course-status:SUSPENDED": "DEBT-00: queued" },
);
check("a queued drift on the exception list is not an error", excused.errors.length === 0, JSON.stringify(excused.errors));

const stale = run({}, { "course-status:SUSPENDED": "DEBT-00: queued" });
check(
  "an exception the two sides no longer need is reported as stale",
  stale.errors.length === 1 && stale.errors[0].includes("drop the exception"),
  JSON.stringify(stale.errors),
);

const parsed = statusMap(BASE.web, "COURSE_STATUS", "web.ts");
check(
  "the multi-line entry is read like the one-line ones",
  parsed.SUSPENDED?.label === "Zawieszony" && parsed.SUSPENDED?.tone === "warning" && Object.keys(parsed).length === 3,
  JSON.stringify(parsed),
);

// A validator whose extractors stopped matching must fail loudly instead of
// reporting a clean run over nothing.
for (const [name, overrides] of [
  ["web map", { web: "// renamed away\n" }],
  ["mobile map", { mobile: "// renamed away\n" }],
]) {
  let threw = false;
  try {
    run(overrides);
  } catch {
    threw = true;
  }
  check(`an unreadable ${name} throws instead of passing vacuously`, threw);
}

let sharedNothing = false;
try {
  run({ mobile: BASE.mobile.replace("ACTIVE:", "ARCHIVED:").replace("SUSPENDED:", "PAUSED:").replace("INACTIVE:", "CLOSED:") });
} catch {
  sharedNothing = true;
}
check("a pair whose maps share no key throws instead of passing vacuously", sharedNothing);

if (failed) {
  console.error(`${failed} status-label-parity test(s) failed`);
  process.exit(1);
}
console.log("All status-label-parity tests passed");
