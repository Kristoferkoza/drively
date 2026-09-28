#!/usr/bin/env node
// Which course is the learner's now is one rule in two apps that share no module:
// the body of `pickCurrentCourse` must be the same text in both, whitespace aside.
// Usage: node scripts/claude/validate-current-course-parity.mjs [--json]
import { readRepoFile, runValidator } from "./validator-cli.mjs";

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

runValidator(
  import.meta.url,
  () => validateCurrentCourseParity({ web: readRepoFile(SOURCES.web), mobile: readRepoFile(SOURCES.mobile) }),
  (result) => `CURRENT_COURSE_PARITY errors=${result.errors.length}`,
);
