#!/usr/bin/env node
import { brokenLinks, relativeLinks } from "./validate-markdown-links.mjs";

const FILES = {
  "PRODUCT.md": [
    "See [the roadmap](docs/backlog/zadania.md) and [the design](DESIGN.md#zasady).",
    "Gone: [an old decision](docs/backlog/decyzje.md).",
    "External: [Expo](https://docs.expo.dev) and [mail](mailto:x@example.com) and [here](#cel).",
    "Code is not a link: `[x](missing.md)`.",
    "```",
    "[inside a fence](missing-too.md)",
    "```",
  ].join("\n"),
  "docs/features/driver-zone.md": "Route group: [page](../../apps/web/src/app/(dashboard)/page.tsx).",
  "docs/design/plan.md": 'Up and over: [audit](../audits/audyt.md "the audit") and [root](/PRODUCT.md).',
};
const EXISTING = new Set([
  "docs/backlog/zadania.md",
  "DESIGN.md",
  "apps/web/src/app/(dashboard)/page.tsx",
  "PRODUCT.md",
]);

const result = brokenLinks({
  files: Object.keys(FILES),
  read: (file) => FILES[file],
  exists: (relative) => EXISTING.has(relative),
});

let failed = 0;
function check(name, condition, detail = "") {
  if (condition) console.log(`PASS ${name}`);
  else {
    failed += 1;
    console.log(`FAIL ${name}${detail ? `: ${detail}` : ""}`);
  }
}

check(
  "a relative link to a deleted file is named with its line",
  result.errors.some((e) => e.startsWith("PRODUCT.md:2:") && e.includes("docs/backlog/decyzje.md")),
  JSON.stringify(result.errors),
);
check(
  "a link resolved against its own folder is named when the target is gone",
  result.errors.some((e) => e.startsWith("docs/design/plan.md:1:") && e.includes("../audits/audyt.md")),
  JSON.stringify(result.errors),
);
check("exactly the two missing targets are reported", result.errors.length === 2, JSON.stringify(result.errors));
check(
  "a target with a route group in parentheses is followed whole",
  !result.errors.some((e) => e.includes("(dashboard")),
  JSON.stringify(result.errors),
);

const prose = relativeLinks(FILES["PRODUCT.md"]).map((link) => link.target);
check("external, mail and anchor links are not files", !prose.some((t) => /^(https?:|mailto:|#)/.test(t)), prose.join());
check("inline code and fenced code are not links", !prose.some((t) => t.startsWith("missing")), prose.join());
check("a fragment does not hide an existing file", !result.errors.some((e) => e.includes("DESIGN.md")), JSON.stringify(result.errors));

if (failed) {
  console.error(`${failed} validate-markdown-links test(s) failed`);
  process.exit(1);
}
console.log("All validate-markdown-links tests passed");
