#!/usr/bin/env node
// STD-52: a path quoted in the agent's and the developers' documentation exists.
//
// `CLAUDE.md`, `.claude/**` and `docs/development/**` steer whoever reads them
// to files by name, and a name that stopped matching steers them to nothing:
// a link to a decision file that was never written, a module that moved. No
// type-check or test sees prose, so this walks every backtick span that looks
// like a path and asks the repository whether it is one.
//
// A path may be written from the repository root or from one of the app roots
// (docs about the backend say `apps/schools/...`), may carry a `:line` or
// `::name` suffix, and may end in a glob. Runtime paths and env files are
// exceptions by design: they exist on a machine, not in Git.
//
// Usage:
//   node scripts/claude/validate-doc-paths.mjs [--json]
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const SCANNED = ["CLAUDE.md", ".claude", "docs/development"];
// Where a quoted path may be rooted: the repository, an app, its source tree,
// or one of the backend apps, since the developer docs name backend modules
// as `selectors/branch_scope.py` from inside `apps/schools`.
const BACKEND_APPS = ["schools", "payments", "users", "common", "driver_zone", "theory", "licensing"];
export const ROOTS = [
  "",
  "apps/backend",
  "apps/backend/apps",
  ...BACKEND_APPS.map((app) => `apps/backend/apps/${app}`),
  "apps/web",
  "apps/web/src",
  "apps/mobile",
  "apps/mobile/src",
];
export const EXCEPTIONS = [/^\.claude\/runtime\//, /(^|\/)\.env/];

const EXTENSIONS =
  /\.(md|py|ts|tsx|mjs|cjs|js|json|yml|yaml|toml|ini|txt|css|html|xlsx|ps1|sh|lock|cfg|example|template)$/i;
// The first segment of a path this validator vouches for. A bare file name
// (`actions.ts`) names a file the surrounding sentence locates, a module
// (`next/image`), a rate (`1000/day`) or a route (`/api/v1/...`) is not a
// file, and none of those is checked.
const ANCHORS = new Set([
  "apps", "docs", "scripts", ".claude", ".github", "config", "tests", "src",
  "components", "e2e", "features",
  "api", "selectors", "serializers", "services", "models", "presenters", "management",
  "schools", "payments", "users", "common", "driver_zone", "theory", "licensing",
]);
const THIRD_PARTY = /^(rest_framework|django|drf_spectacular|node_modules|next|react)\//;

/** Whether a backtick span reads as a repository path rather than code, a flag, a route or a module. */
export function looksLikePath(span) {
  if (!span || /\s/.test(span) || span.length > 200) return false;
  if (/[(){};,=<>|'"*]/.test(span) || span.startsWith("/")) return false;
  const clean = normalise(span);
  if (!clean.includes("/") || THIRD_PARTY.test(clean)) return false;
  if (!/^[A-Za-z0-9_.\-/\[\]]+$/.test(clean)) return false;
  const segments = clean.split("/");
  if (!ANCHORS.has(segments[0])) return false;
  // A two-segment span without an extension (`theory/questions`) is a value
  // or a prefix as often as a directory, so only an extension, a trailing
  // slash or a deeper path is vouched for.
  return EXTENSIONS.test(clean) || span.endsWith("/") || segments.length >= 3;
}

export function normalise(span) {
  return span.replace(/:\d+(-\d+)?$/, "").replace(/::.*$/, "").replace(/\/$/, "").replace(/^\.\//, "");
}

export function* backtickSpans(text) {
  for (const match of text.matchAll(/`([^`\n]+)`/g)) yield match[1];
}

function* markdownFiles(root, relative) {
  const full = path.join(root, relative);
  const stat = fs.statSync(full);
  if (stat.isFile()) {
    if (relative.endsWith(".md")) yield relative;
    return;
  }
  for (const entry of fs.readdirSync(full, { withFileTypes: true })) {
    const child = path.posix.join(relative, entry.name);
    if (entry.isDirectory()) {
      if (child.startsWith(".claude/runtime") || child.startsWith(".claude/worktrees")) continue;
      yield* markdownFiles(root, child);
    } else if (entry.name.endsWith(".md")) {
      yield child;
    }
  }
}

export function validateDocPaths({ root = process.cwd(), exists, read, files } = {}) {
  const has = exists ?? ((relative) => fs.existsSync(path.join(root, relative)));
  const load = read ?? ((relative) => fs.readFileSync(path.join(root, relative), "utf8"));
  const scanned = files ?? SCANNED.flatMap((entry) => (has(entry) ? [...markdownFiles(root, entry)] : []));
  const errors = [];
  let checked = 0;
  const missing = new Map();

  for (const file of scanned) {
    for (const span of backtickSpans(load(file))) {
      if (!looksLikePath(span)) continue;
      const target = normalise(span);
      if (EXCEPTIONS.some((pattern) => pattern.test(target))) continue;
      checked += 1;
      const bases = [...ROOTS, path.posix.dirname(file)];
      const found = bases.some((base) => has(base && base !== "." ? path.posix.join(base, target) : target));
      if (found) continue;
      const key = `${file}: \`${span}\``;
      if (!missing.has(key)) missing.set(key, true);
    }
  }
  for (const key of missing.keys()) errors.push(`${key} does not exist in the repository`);
  return { errors, files: scanned.length, checked };
}

function main() {
  const json = process.argv.includes("--json");
  let result;
  try {
    result = validateDocPaths({ root: process.cwd() });
  } catch (error) {
    console.error(`ERROR: ${error.message}`);
    process.exitCode = 1;
    return;
  }
  if (json) {
    console.log(JSON.stringify(result, null, 2));
  } else {
    for (const error of result.errors) console.error(`ERROR: ${error}`);
    console.log(`DOC_PATHS files=${result.files} checked=${result.checked} errors=${result.errors.length}`);
  }
  if (result.errors.length) process.exitCode = 1;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
