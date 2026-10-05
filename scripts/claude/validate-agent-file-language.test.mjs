#!/usr/bin/env node
import { findPolishProse, isVendoredSkillFile, stripQuotedPolish } from "./validate-agent-file-language.mjs";

// The three shapes where Polish is correct, and the one where it is not. Each
// case is one sentence so a failure names the rule it broke.
const cases = [
  {
    name: "plain Polish prose is reported",
    text: "Uruchom bramkę przed scaleniem.",
    expect: (found) => found === true,
  },
  {
    name: "a backlog column name in backticks is allowed",
    text: "The `Bez człowieka` column decides whether a session may start.",
    expect: (found) => found === false,
  },
  {
    name: "a fenced block is allowed",
    text: "Run this:\n```\npnpm nx test web  # zielone\n```\nThen report.",
    expect: (found) => found === false,
  },
  {
    name: "a quoted product label is allowed",
    text: 'The student lands on „Co teraz?" after signing in.',
    expect: (found) => found === false,
  },
  {
    name: "a link target is allowed",
    text: "See [the queue](docs/backlog/zależności.md) for the order.",
    expect: (found) => found === false,
  },
  {
    name: "Polish outside the allowed shapes is still caught in a file that also has allowed Polish",
    text: "The `Zależy od` column lists IDs. Zadanie ukończone znika z pliku.",
    expect: (found) => found === true,
  },
];

let failed = 0;
for (const testCase of cases) {
  const found = /[ąćęłńóśźżĄĆĘŁŃÓŚŹŻ]/.test(stripQuotedPolish(testCase.text));
  if (testCase.expect(found)) {
    console.log(`PASS ${testCase.name}`);
  } else {
    console.log(`FAIL ${testCase.name} (found=${found})`);
    failed += 1;
  }
}

const vendoredCases = [
  [".claude/skills/commercial-legal-pl/references/INDEX.md", true],
  [".claude/skills/drively-web/SKILL.md", false],
  [".claude/rules/security.md", false],
];
for (const [file, expected] of vendoredCases) {
  const vendored = isVendoredSkillFile(file);
  if (vendored === expected) {
    console.log(`PASS ${file} is ${expected ? "" : "not "}a vendored skill file`);
  } else {
    console.log(`FAIL ${file} vendored=${vendored}, expected ${expected}`);
    failed += 1;
  }
}

// The repository itself must pass, otherwise this validator is decoration.
const { offenders, checked } = findPolishProse();
if (checked === 0) {
  console.log("FAIL the scan found no files at all, so a clean run proves nothing");
  failed += 1;
} else if (offenders.length === 0) {
  console.log(`PASS the ${checked} agent instruction files in this repository are English`);
} else {
  console.log(`FAIL ${offenders.length} file(s) still carry Polish prose`);
  for (const offender of offenders) console.log(`  ${offender.file}:${offender.line}  ${offender.text}`);
  failed += 1;
}

if (failed) {
  console.error(`${failed} agent-file-language test(s) failed`);
  process.exit(1);
}
console.log("All agent-file-language tests passed");
