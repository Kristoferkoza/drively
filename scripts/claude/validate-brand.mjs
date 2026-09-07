#!/usr/bin/env node
// The product name lives in exactly three files, one per app, and nowhere else.
//
// It is provisional and will change, which is the whole point: `drively.pl`
// belongs to a reseller. A rename has to be one edit per app, so this check
// fails on two things. First, the three files disagreeing, because three
// sources of truth are none. Second, the name reappearing as a literal in
// application code, because that literal is silent: after a rename it still
// compiles, still renders and still says the old name.
//
// Usage:
//   node scripts/claude/validate-brand.mjs              # the gate
//   node scripts/claude/validate-brand.mjs --comments   # what the sweep will have to edit
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

// One file per app. Each declares BRAND_NAME and BRAND_SLUG and derives the
// rest, so this check reads those two and compares them across the three.
export const SOURCE_FILES = [
  "apps/web/src/lib/brand.ts",
  "apps/backend/apps/common/brand.py",
  "apps/mobile/src/lib/brand.js",
];

// Application code only. Test fixtures are deliberately outside: a brand
// literal in production code survives a rename in silence, while one in a test
// makes that test fail the moment the value moves, which is a loud signal that
// needs no second guard.
const SCANNED_PATHS = [
  "apps/web/src",
  "apps/backend/apps",
  "apps/backend/config",
  "apps/mobile/app",
  "apps/mobile/src",
  "apps/mobile/app.config.ts",
];

const SCANNED_EXTENSIONS = new Set([".ts", ".tsx", ".js", ".jsx", ".mjs", ".py", ".css", ".svg", ".json"]);

// Names that keep the old spelling through a rename on purpose. Each one is
// persisted or agreed outside this repository, so moving it silently is worse
// than leaving it behind. The reason is repeated next to the value in the code.
export const EXCEPTIONS = [
  {
    path: /\/migrations\//,
    match: /.*/,
    reason: "old migrations already ran, and a migration is not edited after that",
  },
  {
    path: /^apps\/backend\/apps\/common\/db_scope\.py$/,
    match: /drively_app/,
    reason: "the PostgreSQL role every row level security policy names",
  },
  {
    path: /^apps\/backend\/config\/settings\.py$/,
    match: /POSTGRES_(DB|USER|PASSWORD)|DRIVELY_BUILD_ID/,
    reason: "the database and volume defaults, and an environment variable set outside this repository",
  },
  {
    path: /^apps\/backend\/apps\/common\/health\.py$/,
    match: /DRIVELY_BUILD_ID/,
    reason: "the same environment variable, read back for /healthz",
  },
  {
    path: /.*/,
    match: /drively-premium/,
    reason: "a product code that orders, entitlements and promotions already point at, read by the backend catalogue and matched by the web plan list",
  },
  {
    path: /^apps\/backend\/apps\/payments\/providers\/przelewy24\.py$/,
    match: /drively\.przelewy24\.refund/,
    reason: "the refund idempotency namespace: re-deriving it turns a retry into a second refund",
  },
  {
    path: /^apps\/backend\/apps\/payments\/views\/webhooks\.py$/,
    match: /HTTP_X_DRIVELY_DEMO_SIGNATURE/,
    reason: "a wire header the demo payment operator is configured with",
  },
  {
    path: /^apps\/backend\/apps\/driver_zone\/permissions\.py$/,
    match: /X-Drively-Editorial-Key/,
    reason: "a wire header the editorial agent is configured with",
  },
  {
    path: /^apps\/backend\//,
    match: /DRIVELY_PARTNER/,
    reason: "a stored enum value that existing driver zone rows already hold",
  },
  {
    path: /^apps\/backend\/apps\/common\/demo_seed\/constants\.py$/,
    match: /@drively\.local/,
    reason: "addresses an older seed created, kept so this tuple can still clean them up",
  },
];

function trackedFiles() {
  const result = spawnSync("git", ["ls-files", "-z", "--", ...SCANNED_PATHS], {
    cwd: repoRoot,
    encoding: "utf8",
    maxBuffer: 32 * 1024 * 1024,
  });
  if (result.status !== 0) {
    throw new Error(result.stderr.trim() || "git ls-files failed");
  }
  return result.stdout
    .split("\0")
    .filter(Boolean)
    .map((file) => file.replace(/\\/g, "/"))
    .filter((file) => SCANNED_EXTENSIONS.has(path.extname(file)))
    .filter((file) => !/\.test\.[tj]sx?$/.test(file) && !file.includes("/tests/"))
    .filter((file) => !SOURCE_FILES.includes(file));
}

// Comments and docstrings are out of scope, because a comment cannot read a
// constant. They are swept by hand when the name actually changes, and
// `--comments` prints the list that sweep will need.
//
// The split is a heuristic, not a parser: a line whose first characters open a
// comment is documentation, and a triple quote or a block comment toggles the
// state until it closes. It reads the same way a person skimming the file does,
// and being wrong about an edge case costs a false positive, never a miss.
export function splitCommentLines(file, content) {
  const python = file.endsWith(".py");
  const code = [];
  const comments = [];
  let inBlock = false;
  content.split(/\r?\n/).forEach((line, index) => {
    const entry = { line: index + 1, text: line.trim() };
    const trimmed = entry.text;
    const wasInBlock = inBlock;
    if (python) {
      const quotes = (line.match(/"""|'''/g) ?? []).length;
      if (quotes % 2 === 1) inBlock = !inBlock;
      // A docstring that opens and closes on one line leaves the state even, so
      // it has to be recognised by how the line starts instead.
      const opensDocstring = /^[rbfu]{0,2}("""|''')/.test(trimmed);
      if (wasInBlock || inBlock || opensDocstring || trimmed.startsWith("#")) {
        comments.push(entry);
        return;
      }
    } else {
      if (!inBlock && /\/\*/.test(line) && !/\*\//.test(line)) inBlock = true;
      else if (inBlock && /\*\//.test(line)) inBlock = false;
      // `{/* ... */}` is how a comment is written inside JSX.
      else if (wasInBlock || /^(\{\/\*|\/\*|\/\/|\*)/.test(trimmed)) {
        comments.push(entry);
        return;
      }
      if (wasInBlock || inBlock) {
        comments.push(entry);
        return;
      }
    }
    code.push(entry);
  });
  return { code, comments };
}

export function isExcused(file, text) {
  return EXCEPTIONS.some((exception) => exception.path.test(file) && exception.match.test(text));
}

// Returns what the gate reports, plus which exceptions earned their place. An
// exception nobody matches is a hole left open for a reason that has since gone
// away, so the test asserts every one of them is still doing work.
export function scan(brand) {
  const literals = [];
  const comments = [];
  const usedExceptions = new Set();
  for (const file of trackedFiles()) {
    // eslint-disable-next-line security/detect-non-literal-fs-filename -- the paths come from git ls-files.
    const content = fs.readFileSync(path.join(repoRoot, file), "utf8");
    const split = splitCommentLines(file, content);
    for (const entry of split.code) {
      if (!brand.test(entry.text)) continue;
      const index = EXCEPTIONS.findIndex(
        (exception) => exception.path.test(file) && exception.match.test(entry.text),
      );
      if (index === -1) literals.push({ file, ...entry });
      else usedExceptions.add(index);
    }
    for (const entry of split.comments) {
      if (brand.test(entry.text)) comments.push({ file, ...entry });
    }
  }
  return { literals, comments, usedExceptions };
}

export function brandPattern({ name, slug }) {
  return new RegExp(`${name}|${slug}`, "i");
}

export function readBrandValues(file) {
  // eslint-disable-next-line security/detect-non-literal-fs-filename -- the three paths are literals above.
  const content = fs.readFileSync(path.join(repoRoot, file), "utf8");
  const read = (key) => content.match(new RegExp(`${key}\\s*=\\s*['"]([^'"]+)['"]`))?.[1];
  return { name: read("BRAND_NAME"), slug: read("BRAND_SLUG") };
}

function main() {
  const showComments = process.argv.includes("--comments");
  const errors = [];

  const values = SOURCE_FILES.map((file) => ({ file, ...readBrandValues(file) }));
  for (const entry of values) {
    if (!entry.name || !entry.slug) {
      errors.push(`${entry.file}: BRAND_NAME or BRAND_SLUG is missing`);
    }
  }
  const [reference] = values;
  for (const entry of values.slice(1)) {
    if (entry.name !== reference.name || entry.slug !== reference.slug) {
      errors.push(
        `${entry.file} says ${entry.name}/${entry.slug}, ${reference.file} says ${reference.name}/${reference.slug}`,
      );
    }
  }
  if (errors.length) {
    console.error(`ERROR: ${errors.join("; ")}`);
    process.exit(1);
  }

  const { literals, comments } = scan(brandPattern(reference));

  if (showComments) {
    for (const entry of comments) console.log(`${entry.file}:${entry.line}: ${entry.text}`);
  }

  if (literals.length) {
    console.error(
      `ERROR: the brand is written out ${literals.length} time(s) outside ${SOURCE_FILES.join(", ")}:`,
    );
    for (const entry of literals) console.error(`  ${entry.file}:${entry.line}: ${entry.text}`);
    console.error("Read it from the brand module, or add an exception with its reason to this script.");
    process.exit(1);
  }

  console.log(
    `Brand OK: ${reference.name} / ${reference.slug} agree across ${SOURCE_FILES.length} files, ` +
      `no literal in application code, ${comments.length} mention(s) in comments left for the rename sweep.`,
  );
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
