// The command-line shell the validators here share, so each keeps only its own check: the
// repository root, a source read from it, and the plain or `--json` report with its exit code.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");

export function readRepoFile(relative) {
  return fs.readFileSync(path.join(REPO_ROOT, relative), "utf8");
}

// Runs only when `moduleUrl` is the script node started, never on import from a test. `check`
// returns `{ errors }`; `summary` turns that result into the line printed after the errors.
export function runValidator(moduleUrl, check, summary) {
  if (!process.argv[1] || fileURLToPath(moduleUrl) !== path.resolve(process.argv[1])) return;
  let result;
  try {
    result = check();
  } catch (error) {
    console.error(`ERROR: ${error.message}`);
    process.exitCode = 1;
    return;
  }
  if (process.argv.includes("--json")) {
    console.log(JSON.stringify(result, null, 2));
  } else {
    for (const error of result.errors) console.error(`ERROR: ${error}`);
    console.log(summary(result));
  }
  if (result.errors.length) process.exitCode = 1;
}
