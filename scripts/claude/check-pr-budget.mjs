#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";

const root = process.cwd();
const args = process.argv.slice(2);
const value = (name) => {
  const index = args.indexOf(name);
  return index >= 0 ? args[index + 1] : undefined;
};
const has = (name) => args.includes(name);

function run(command, commandArgs, required = true) {
  const result = spawnSync(command, commandArgs, { cwd: root, encoding: "utf8" });
  if (required && result.status !== 0) {
    const detail = (result.stderr || result.stdout || "command failed").trim();
    throw new Error(`${command} ${commandArgs.join(" ")}: ${detail}`);
  }
  return result;
}

function globRegex(glob) {
  let pattern = "";
  for (let i = 0; i < glob.length; i += 1) {
    const char = glob[i];
    if (char === "*" && glob[i + 1] === "*") {
      pattern += ".*";
      i += 1;
    } else if (char === "*") pattern += "[^/]*";
    else if (char === "?") pattern += "[^/]";
    else pattern += char.replace(/[\\^$+?.()|{}[\]]/g, "\\$&");
  }
  return new RegExp(`^${pattern}$`);
}

function loadConfig() {
  const configPath = path.join(root, ".claude/pr-budget.json");
  if (!fs.existsSync(configPath)) return { limit: 400, generatedPaths: [] };
  return JSON.parse(fs.readFileSync(configPath, "utf8"));
}

function discoverBase() {
  const explicit = value("--base");
  if (explicit) return explicit;
  const result = run("gh", ["pr", "view", "--json", "baseRefName", "--jq", ".baseRefName"], false);
  if (result.status === 0 && result.stdout.trim()) return result.stdout.trim();
  throw new Error("Cannot discover PR base. Pass --base <branch> before creating a new PR.");
}

function resolveRef(base) {
  const candidates = base.startsWith("origin/") ? [base] : [`origin/${base}`, base];
  for (const candidate of candidates) {
    const result = run("git", ["rev-parse", "--verify", `${candidate}^{commit}`], false);
    if (result.status === 0) return candidate;
  }
  throw new Error(`Cannot resolve base branch: ${base}. Fetch origin first.`);
}

try {
  const config = loadConfig();
  const renameOnly = has("--rename-only");
  const defaultLimit = renameOnly ? config.renameOnlyLimit || config.limit : config.limit;
  const limit = Number(value("--limit") || defaultLimit || 400);
  if (!Number.isFinite(limit) || limit < 1) throw new Error("PR budget limit must be a positive number.");
  const status = run("git", ["status", "--porcelain"]).stdout.trim();
  if (status) throw new Error("Working tree is dirty. Commit all intended changes before measuring the PR budget.");
  const base = discoverBase();
  const baseRef = resolveRef(base);
  const generatedMatchers = (config.generatedPaths || []).map(globRegex);
  const diff = run("git", ["diff", "--numstat", "--find-renames", `${baseRef}...HEAD`]).stdout;
  const files = diff.trim() ? diff.trimEnd().split(/\r?\n/).map((line) => {
    const [addedRaw, deletedRaw, ...pathParts] = line.split("\t");
    const filePath = pathParts.join("\t").replaceAll("\\", "/");
    const binary = addedRaw === "-" || deletedRaw === "-";
    const added = binary ? 0 : Number(addedRaw);
    const deleted = binary ? 0 : Number(deletedRaw);
    const changed = binary ? 1 : added + deleted;
    const generated = generatedMatchers.some((matcher) => matcher.test(filePath));
    return { path: filePath, added, deleted, changed, generated, binary };
  }) : [];
  const counted = files.filter((file) => !file.generated);
  const changedLines = counted.reduce((sum, file) => sum + file.changed, 0);
  const ignoredLines = files.filter((file) => file.generated).reduce((sum, file) => sum + file.changed, 0);
  const addedLines = counted.reduce((sum, file) => sum + file.added, 0);
  const deletedLines = counted.reduce((sum, file) => sum + file.deleted, 0);
  const netLines = addedLines - deletedLines;
  const result = {
    base, baseRef, limit, renameOnly, changedLines,
    ignoredGeneratedLines: ignoredLines, addedLines, deletedLines, netLines, files,
  };

  if (has("--json")) console.log(JSON.stringify(result, null, 2));
  else {
    const label = renameOnly ? " (rename-only)" : "";
    console.log(`PR budget: ${changedLines}/${limit}${label} changed non-generated lines against ${baseRef}`);
    if (ignoredLines) console.log(`Ignored generated lines: ${ignoredLines}`);
    for (const file of files) {
      console.log(`${file.generated ? "generated" : "counted"}\t${file.changed}\t${file.path}`);
    }
  }

  // The raised rename-only ceiling is not a claim the author gets to make in prose.
  // A mechanical substitution swaps lines; it never grows or shrinks the tree. Net-zero
  // is the one property of "this is only a rename" that a script can check, so the
  // higher limit is spent only where it holds. It does not prove the substitution is
  // correct - that is what the tests and the reviewer are for.
  if (renameOnly && netLines !== 0) {
    const direction = netLines > 0 ? `adds ${netLines}` : `removes ${-netLines}`;
    console.error(
      `ERROR: --rename-only requires a net-zero diff, but this PR ${direction} non-generated lines `
      + `(+${addedLines}/-${deletedLines}). A rename substitutes lines, it does not add or remove them. `
      + `Drop --rename-only and split the slice under the ${config.limit || 400}-line budget.`,
    );
    process.exitCode = 2;
  } else if (changedLines > limit) {
    console.error(`ERROR: PR exceeds the ${limit}-line budget by ${changedLines - limit} lines. Split the slice.`);
    process.exitCode = 2;
  }
} catch (error) {
  console.error(`ERROR: ${error.message}`);
  process.exitCode = 1;
}
