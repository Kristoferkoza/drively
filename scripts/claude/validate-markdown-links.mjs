#!/usr/bin/env node
// A relative Markdown link in any tracked `.md` points at a file or folder that exists;
// `validate-doc-paths.mjs` reads only backticked paths, so links broke without a signal.
// Usage: node scripts/claude/validate-markdown-links.mjs [--json]
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

import { REPO_ROOT, runValidator } from "./validator-cli.mjs";

// `[text](target)` and `[text](target "title")`; a target may hold balanced parentheses, as a
// Next.js route group such as `(dashboard)` does.
const LINK = /\[[^\]]*\]\(\s*<?((?:[^()\s<>]|\([^()\s]*\))+)>?(?:\s+"[^"]*")?\s*\)/g;
const EXTERNAL = /^([a-z][a-z0-9+.-]*:|\/\/|#)/i;

/** The link targets of one Markdown text, fenced code and inline code left out. */
export function relativeLinks(text) {
  const links = [];
  let fenced = false;
  text.split("\n").forEach((line, index) => {
    if (/^\s*(```|~~~)/.test(line)) {
      fenced = !fenced;
      return;
    }
    if (fenced) return;
    const prose = line.replace(/`[^`]*`/g, "");
    for (const match of prose.matchAll(LINK)) {
      const target = match[1];
      if (EXTERNAL.test(target)) continue;
      links.push({ line: index + 1, target });
    }
  });
  return links;
}

export function brokenLinks({ files, read, exists }) {
  const errors = [];
  let checked = 0;
  for (const file of files) {
    for (const { line, target } of relativeLinks(read(file))) {
      checked += 1;
      const bare = decodeURIComponent(target.split("#")[0].split("?")[0]);
      if (!bare) continue;
      const resolved = bare.startsWith("/") ? bare.slice(1) : path.posix.join(path.posix.dirname(file), bare);
      if (!exists(resolved)) errors.push(`${file}:${line}: link to "${target}", which does not exist`);
    }
  }
  return { errors, files: files.length, checked };
}

function trackedMarkdown(root) {
  return execFileSync("git", ["ls-files", "*.md"], { cwd: root, encoding: "utf8" })
    .split("\n")
    .filter(Boolean);
}

runValidator(
  import.meta.url,
  () =>
    brokenLinks({
      files: trackedMarkdown(REPO_ROOT),
      read: (file) => fs.readFileSync(path.join(REPO_ROOT, file), "utf8"),
      // eslint-disable-next-line security/detect-non-literal-fs-filename -- a path joined from a tracked file and its own link.
      exists: (relative) => fs.existsSync(path.join(REPO_ROOT, relative)),
    }),
  (result) => `MARKDOWN_LINKS files=${result.files} checked=${result.checked} errors=${result.errors.length}`,
);
