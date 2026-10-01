#!/usr/bin/env node
import { looksLikePath, normalise, validateDocPaths } from "./validate-doc-paths.mjs";

// A fake repository: the validator only asks whether a path exists, so a set
// of paths stands in for the checkout and one fact can change per case.
const REPO = new Set([
  "docs/development/api.md",
  "docs/development/testing.md",
  "apps/web/src/server/api.ts",
  "apps/backend/apps/schools/selectors/students.py",
  "scripts/claude/validate-backlog.mjs",
  ".claude/rules",
  ".claude/rules/security.md",
  "apps/backend/config/settings.py",
]);

function run(docs, repo = REPO, ignored = new Set()) {
  return validateDocPaths({
    exists: (relative) => repo.has(relative),
    read: (file) => docs[file],
    files: Object.keys(docs),
    ignored: (paths) => new Set(paths.filter((relative) => ignored.has(relative))),
    names: new Set(["drively-web", "drively-scout"]),
  });
}

let failed = 0;
function check(name, condition) {
  console.log(`${condition ? "PASS" : "FAIL"} ${name}`);
  if (!condition) failed += 1;
}

// existing paths pass, from the root and from an app root
{
  const result = run({
    "docs/development/api.md":
      "Read `scripts/claude/validate-backlog.mjs`, `apps/web/src/server/api.ts`, `selectors/students.py` and `config/settings.py`.",
  });
  check("existing paths pass from the root and from app roots", result.errors.length === 0 && result.checked === 4);
}

// a missing path is reported with its file
{
  const result = run({
    "docs/development/api.md": "See `docs/backlog/komunikacja/kom-06-wybor-dostawcy-poczty.md`.",
  });
  check(
    "a missing path is reported with the file that names it",
    result.errors.length === 1 &&
      result.errors[0].includes("docs/development/api.md") &&
      result.errors[0].includes("kom-06-wybor-dostawcy-poczty.md"),
  );
}

// line and symbol suffixes are stripped before the lookup
{
  const result = run({
    "docs/development/api.md":
      "`apps/web/src/server/api.ts:12`, `selectors/students.py:239-260`, `scripts/claude/validate-backlog.mjs::main` and `.claude/rules/`.",
  });
  check("line, range and symbol suffixes are stripped", result.errors.length === 0 && result.checked === 4);
  check("normalise strips a trailing slash and a leading dot", normalise("./docs/development/") === "docs/development");
}

// a path relative to the document's own directory resolves
{
  const result = run({ "docs/development/api.md": "Companion: `testing.md` is not a path, but `docs/development/testing.md` is." });
  check("a root-relative path beside the document resolves", result.errors.length === 0 && result.checked === 1);
}

// a path git ignores is exempt whether or not it is on disk, any other missing path is not
{
  const result = run(
    { "docs/development/api.md": "Delete `apps/web/.next`, touch `.claude/runtime/stop-loop`, read `docs/nope.md`." },
    REPO,
    new Set(["apps/web/.next", ".claude/runtime/stop-loop"]),
  );
  check("ignored paths pass while missing", result.errors.length === 1 && result.errors[0].includes("docs/nope.md"));
}

// the real .gitignore: a directory pattern such as `.next/` matches a missing path
{
  const result = validateDocPaths({
    exists: () => false,
    read: () => "`apps/web/.next`, `.claude/runtime/stop-loop`, `apps/backend/.env` and `docs/nope.md`",
    files: ["docs/development/api.md"],
  });
  check(
    "git-ignored build, runtime and env paths pass in a checkout without them",
    result.errors.length === 1 && result.errors[0].includes("docs/nope.md"),
  );
}

// spans that are not paths are ignored rather than reported
{
  const spans = ["1/3", "1000/day", "next/image", "/api/v1/schools/", "theory/questions", "actions.ts", "a || b", "GET /schools/search/"];
  check("rates, modules, routes, prefixes and code are not paths", spans.every((span) => !looksLikePath(span)));
  const result = run({ "docs/development/api.md": spans.map((span) => `\`${span}\``).join(" ") });
  check("ignored spans produce no error and no check", result.errors.length === 0 && result.checked === 0);
}

// a repository without the file fails rather than passing vacuously
{
  const result = run({ "docs/development/api.md": "`apps/web/src/server/api.ts`" }, new Set());
  check("an empty repository reports the path instead of passing", result.errors.length === 1);
}

// routing that names a skill or subagent which does not exist
{
  const result = run({ "CLAUDE.md": "Use `drively-web`, then `drively-scout`; not `drively-seed-demo-data`. Container `drively-backend-backend-1`." });
  check("an unknown drively-* name fails and a container name does not", result.errors.length === 1 && /drively-seed-demo-data/.test(result.errors[0]));
}

if (failed) process.exit(1);
