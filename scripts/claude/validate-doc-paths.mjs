#!/usr/bin/env node
// A backtick path in the agent and developer docs exists, from the repo or an app root, with
// `:line`/`::name` suffixes and globs; a path git ignores is exempt, a fresh checkout lacks it.
// Usage: node scripts/claude/validate-doc-paths.mjs [--json]
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

import { REPO_ROOT, runValidator } from "./validator-cli.mjs";

export const SCANNED = [
  "CLAUDE.md", ".claude", "docs/development",
  "apps/web/CLAUDE.md", "apps/mobile/CLAUDE.md", "apps/backend/CLAUDE.md", "apps/web/.claude", "apps/mobile/.claude",
];
const SKILL_DIRS = [".claude/skills", "apps/web/.claude/skills", "apps/mobile/.claude/skills"];

// Every drively-* skill and subagent that exists, so routing cannot name one that does not.
function knownNames(root) {
  const names = new Set();
  for (const dir of SKILL_DIRS) {
    const full = path.join(root, dir);
    if (fs.existsSync(full)) for (const entry of fs.readdirSync(full)) names.add(entry);
  }
  const agents = path.join(root, ".claude/agents");
  if (fs.existsSync(agents)) for (const entry of fs.readdirSync(agents)) names.add(entry.replace(/\.md$/, ""));
  return names;
}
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

const EXTENSIONS =
  /\.(md|py|ts|tsx|mjs|cjs|js|json|yml|yaml|toml|ini|txt|css|html|xlsx|ps1|sh|lock|cfg|example|template)$/i;
// The first segment of a path this validator vouches for; a bare file name, a module,
// a rate or a route is not checked.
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

// A directory pattern such as `.next/` matches a path that is not on disk only through a child; a trailing
// slash instead matches the blank lines of `apps/web/.gitignore` for anything under `apps/web`.
function gitIgnored(root) {
  return (paths) => {
    const result = spawnSync("git", ["check-ignore", "--stdin"], {
      cwd: root,
      input: paths.flatMap((relative) => [relative, `${relative}/_`]).join("\n"),
    });
    return new Set((result.stdout?.toString() ?? "").split(/\r?\n/).filter(Boolean).map((line) => line.replace(/\/_$/, "")));
  };
}

export function validateDocPaths({ root = process.cwd(), exists, read, files, ignored, names } = {}) {
  const known = names ?? knownNames(root);
  const has = exists ?? ((relative) => fs.existsSync(path.join(root, relative)));
  const load = read ?? ((relative) => fs.readFileSync(path.join(root, relative), "utf8"));
  const ignoredOf = ignored ?? gitIgnored(root);
  const scanned = files ?? SCANNED.flatMap((entry) => (has(entry) ? [...markdownFiles(root, entry)] : []));
  const errors = [];
  let checked = 0;
  const missing = new Map();

  for (const file of scanned) {
    for (const span of backtickSpans(load(file))) {
      // A container name (`drively-backend-backend-1`) ends in its replica number.
      if (/^drively-[a-z0-9-]+$/.test(span) && !/-\d+$/.test(span)) {
        checked += 1;
        if (!known.has(span)) errors.push(`${file}: \`${span}\` names no skill or subagent in the repository`);
        continue;
      }
      if (!looksLikePath(span)) continue;
      const target = normalise(span);
      checked += 1;
      const candidates = [...ROOTS, path.posix.dirname(file)].map((base) =>
        base && base !== "." ? path.posix.join(base, target) : target,
      );
      if (candidates.some((candidate) => has(candidate))) continue;
      missing.set(`${file}: \`${span}\``, candidates);
    }
  }
  const skipped = missing.size ? ignoredOf([...new Set([...missing.values()].flat())]) : new Set();
  for (const [key, candidates] of missing) {
    if (!candidates.some((candidate) => skipped.has(candidate))) errors.push(`${key} does not exist in the repository`);
  }
  return { errors, files: scanned.length, checked };
}

runValidator(
  import.meta.url,
  () => validateDocPaths({ root: REPO_ROOT }),
  (result) => `DOC_PATHS files=${result.files} checked=${result.checked} errors=${result.errors.length}`,
);
