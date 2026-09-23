#!/usr/bin/env node
import {
  extractRuleBody,
  validateCurrentCourseParity,
} from "./validate-current-course-parity.mjs";

let failed = 0;
function check(name, ok, detail = "") {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${ok ? "" : ` ${detail}`}`);
  if (!ok) failed += 1;
}

const source = (body, indent = "    ") => `
export function pickCurrentCourse(courses: MyCourse[]): MyCourse | null {
${indent}${body}
}
`;

const RULE = "return [...courses].sort((a, b) => { return 0; }).at(0) ?? null;";

const same = validateCurrentCourseParity({
  web: source(RULE),
  mobile: source(RULE, "        "),
});
check("the same rule, indented differently, passes", same.ok, same.errors.join());

const drifted = validateCurrentCourseParity({
  web: source(RULE),
  mobile: source("return courses.at(0) ?? null;"),
});
check("a different rule fails", !drifted.ok);

let threw = false;
try {
  extractRuleBody("export function somethingElse() {}", "fixture.ts");
} catch {
  threw = true;
}
check("a missing rule is an error, not a pass", threw);

threw = false;
try {
  extractRuleBody(
    "export function pickCurrentCourse(courses) { return {",
    "fixture.ts",
  );
} catch {
  threw = true;
}
check("an unclosed body is an error, not a pass", threw);

process.exitCode = failed ? 1 : 0;
