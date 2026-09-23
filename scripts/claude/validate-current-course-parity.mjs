#!/usr/bin/env node
// Which course is the learner's now is one rule, and it has to live in two
// apps because web and mobile share no module. Both wrote their own version,
// and the two disagreed on the tie: the panel took the earliest start, the
// feed took the nearest lesson, so one learner with two enrolments saw two
// different courses called "your course".
//
// The body of `pickCurrentCourse` has to be the same text in both, whitespace
// aside. A test inside one app cannot see the other, which is why this lives
// here.
//
// Usage:
//   node scripts/claude/validate-current-course-parity.mjs [--json]
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const SOURCES = {
  web: "apps/web/src/app/(dashboard)/strefa-kierowcy/lib/panel/panel-course.ts",
  mobile: "apps/mobile/src/features/feed/tasks.ts",
};

/** The body of `pickCurrentCourse`, from its opening brace to the closing one. */
export function extractRuleBody(text, file) {
  const start = text.indexOf("export function pickCurrentCourse(");
  if (start < 0) throw new Error(`no pickCurrentCourse in ${file}`);

  const open = text.indexOf("{", start);
  if (open < 0) throw new Error(`pickCurrentCourse in ${file} has no body`);

  let depth = 0;
  for (let index = open; index < text.length; index += 1) {
    if (text[index] === "{") depth += 1;
    if (text[index] === "}") {
      depth -= 1;
      if (depth === 0) return text.slice(open + 1, index);
    }
  }
  throw new Error(`pickCurrentCourse in ${file} is not closed`);
}

/** Whitespace differs with each app's printWidth; the rule must not. */
const normalize = (body) => body.replace(/\s+/g, " ").trim();

export function validateCurrentCourseParity({ web, mobile }) {
  const errors = [];
  const webRule = normalize(extractRuleBody(web, SOURCES.web));
  const mobileRule = normalize(extractRuleBody(mobile, SOURCES.mobile));

  if (webRule !== mobileRule) {
    errors.push(
      `pickCurrentCourse differs:\n  web:    ${webRule}\n  mobile: ${mobileRule}`,
    );
  }

  return { ok: errors.length === 0, errors, rule: webRule };
}

function main() {
  const root = path.resolve(
    path.dirname(fileURLToPath(import.meta.url)),
    "..",
    "..",
  );
  const read = (file) => fs.readFileSync(path.join(root, file), "utf8");
  const result = validateCurrentCourseParity({
    web: read(SOURCES.web),
    mobile: read(SOURCES.mobile),
  });

  if (process.argv.includes("--json")) {
    console.log(JSON.stringify(result));
  } else if (result.ok) {
    console.log("Current course parity OK");
  } else {
    for (const error of result.errors) console.error(error);
  }
  process.exitCode = result.ok ? 0 : 1;
}

if (
  process.argv[1] &&
  fileURLToPath(import.meta.url) === path.resolve(process.argv[1])
) {
  main();
}
