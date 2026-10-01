#!/usr/bin/env node
// Every environment variable the code reads has a table row in environment.md, and the
// "refuses to start without" list names exactly what compose.prod.yml marks `:?`.
// Usage: node scripts/claude/validate-env-docs.mjs [--json]
import fs from "node:fs";
import path from "node:path";

import { REPO_ROOT, runValidator } from "./validator-cli.mjs";

export const DOC = "docs/development/environment.md";
export const SETTINGS = "apps/backend/config/settings.py";
export const COMPOSE = "compose.prod.yml";
export const WEB_CONFIG = "apps/web/next.config.ts";
export const WEB_SOURCE = "apps/web/src";

// Set by the runtime or the build tool, not by whoever deploys.
export const NOT_DEPLOYMENT_SETTINGS = new Set(["NODE_ENV", "NEXT_RUNTIME"]);

const REQUIRED_HEADING = "### Variables it refuses to start without";

// A pattern that stops matching would turn this check into one that passes forever.
function requireFound(names, what) {
  if (!names.size) throw new Error(`found no ${what} - the extraction pattern stopped matching, fix the validator`);
  return names;
}

export function settingsNames(text) {
  const names = new Set();
  for (const match of text.matchAll(/env(?:\.\w+)?\(\s*["']([A-Z][A-Z0-9_]+)["']/g)) names.add(match[1]);
  for (const match of text.matchAll(/os\.environ(?:\.get)?[([]\s*["']([A-Z][A-Z0-9_]+)["']/g)) names.add(match[1]);
  // The `environ.Env(...)` schema declares a name with its type and default.
  for (const match of text.matchAll(/^\s{4}([A-Z][A-Z0-9_]+)=\(/gm)) names.add(match[1]);
  return requireFound(names, "variables in settings.py");
}

export function composeNames(text) {
  return requireFound(new Set([...text.matchAll(/\$\{([A-Z][A-Z0-9_]*)/g)].map((m) => m[1])), "variables in compose.prod.yml");
}

export function composeRequired(text) {
  return requireFound(new Set([...text.matchAll(/\$\{([A-Z][A-Z0-9_]*):\?/g)].map((m) => m[1])), "required variables in compose.prod.yml");
}

// Comment lines are prose, and one spells `process.env.NEXT_PUBLIC_X` as an example. Line-based,
// because a glob such as `'/**'` in code would open a block comment for a regex.
const withoutComments = (text) =>
  text
    .split("\n")
    .filter((line) => !/^\s*(\/\/|\/\*|\*)/.test(line))
    .join("\n");

export function webNames(texts) {
  const names = new Set();
  for (const text of texts) {
    for (const match of withoutComments(text).matchAll(/process\.env\.([A-Z][A-Z0-9_]+)/g)) names.add(match[1]);
  }
  for (const name of NOT_DEPLOYMENT_SETTINGS) names.delete(name);
  return requireFound(names, "process.env reads in the web app");
}

export function documentedNames(doc) {
  return requireFound(new Set([...doc.matchAll(/^\|\s*`([A-Z][A-Z0-9_]+)`/gm)].map((m) => m[1])), "table rows in environment.md");
}

export function documentedRequired(doc) {
  const start = doc.indexOf(REQUIRED_HEADING);
  if (start < 0) throw new Error(`no "${REQUIRED_HEADING}" section in ${DOC}`);
  const body = doc.slice(start + REQUIRED_HEADING.length).trimStart();
  const firstParagraph = body.slice(0, body.search(/\n\s*\n/));
  return requireFound(new Set([...firstParagraph.matchAll(/`([A-Z][A-Z0-9_]+)`/g)].map((m) => m[1])), "names in the required list");
}

function webSourceTexts(root) {
  const walk = (dir) =>
    // eslint-disable-next-line security/detect-non-literal-fs-filename -- walks a literal directory of this repo.
    fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) return walk(full);
      return /\.(ts|tsx|mjs|js)$/.test(entry.name) && !/\.test\./.test(entry.name) ? [full] : [];
    });
  // eslint-disable-next-line security/detect-non-literal-fs-filename -- files found by the walk above.
  return walk(path.join(root, WEB_SOURCE)).map((file) => fs.readFileSync(file, "utf8"));
}

export function validateEnvDocs({ root = process.cwd(), read, webTexts } = {}) {
  const load = read ?? ((relative) => fs.readFileSync(path.join(root, relative), "utf8"));
  const doc = load(DOC);
  const compose = load(COMPOSE);
  const sources = new Map();
  const note = (names, where) => {
    for (const name of names) sources.set(name, [...(sources.get(name) ?? []), where]);
  };
  note(settingsNames(load(SETTINGS)), SETTINGS);
  note(composeNames(compose), COMPOSE);
  note(webNames([load(WEB_CONFIG), ...(webTexts ?? webSourceTexts(root))]), "apps/web");

  const documented = documentedNames(doc);
  const errors = [...sources.keys()]
    .filter((name) => !documented.has(name))
    .sort()
    .map((name) => `${name} (read by ${sources.get(name).join(", ")}) has no table row in ${DOC}`);

  const required = composeRequired(compose);
  const listed = documentedRequired(doc);
  for (const name of [...required].filter((n) => !listed.has(n)).sort()) {
    errors.push(`${name} is required (":?") in ${COMPOSE} but missing from "${REQUIRED_HEADING}"`);
  }
  for (const name of [...listed].filter((n) => !required.has(n)).sort()) {
    errors.push(`${name} is listed under "${REQUIRED_HEADING}" but ${COMPOSE} does not require it`);
  }

  return { errors, read: sources.size, documented: documented.size };
}

runValidator(
  import.meta.url,
  () => validateEnvDocs({ root: REPO_ROOT }),
  (result) => `ENV_DOCS read=${result.read} documented=${result.documented} errors=${result.errors.length}`,
);
