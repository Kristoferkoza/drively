#!/usr/bin/env node
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { descriptionOverlap, validateSkills } from "./validate-skills.mjs";

const VALID_DESCRIPTION = "Use when changing the Drively backend Django services, serializers, or containers.";

function makeRoot(files) {
  const root = mkdtempSync(path.join(tmpdir(), "drively-skill-validation-"));
  for (const [relative, content] of Object.entries(files)) {
    const absolute = path.join(root, relative);
    mkdirSync(path.dirname(absolute), { recursive: true });
    writeFileSync(absolute, content);
  }
  return root;
}

function skillMd({ name = "drively-example", description = VALID_DESCRIPTION, extraFrontmatter = "", body = "Body." } = {}) {
  return `---\nname: ${name}\ndescription: ${description}\n${extraFrontmatter}---\n# Skill\n\n${body}\n`;
}

const cases = [
  {
    name: "valid skill passes",
    files: { ".claude/skills/drively-example/SKILL.md": skillMd() },
    expect: (result) => result.errors.length === 0 && result.checked === 1,
  },
  {
    name: "third-party skill skips the drively policy",
    files: { ".claude/skills/impeccable/SKILL.md": "---\nname: impeccable\ndescription: Upstream skill.\n---\nbody\n" },
    expect: (result) => result.errors.length === 0 && result.skipped.length === 1,
  },
  {
    name: "third-party skill still has to load",
    files: { ".claude/skills/impeccable/SKILL.md": "no frontmatter at all" },
    expect: (result) => result.errors.some((error) => error.includes("impeccable: SKILL.md frontmatter")),
  },
  {
    name: "a loop skill must stay model-invocable",
    files: { ".claude/skills/drively-next-slice/SKILL.md": skillMd({ name: "drively-next-slice", extraFrontmatter: "disable-model-invocation: true\n" }) },
    expect: (result) => result.errors.some((error) => error.includes("must stay model-invocable")),
  },
  {
    name: "unknown frontmatter key fails",
    files: { ".claude/skills/drively-example/SKILL.md": skillMd({ extraFrontmatter: "allowed_tools: Read\n" }) },
    expect: (result) => result.errors.some((error) => error.includes("'allowed_tools' is not one Claude Code reads")),
  },
  {
    name: "name must match directory",
    files: { ".claude/skills/drively-example/SKILL.md": skillMd({ name: "drively-other" }) },
    expect: (result) => result.errors.some((error) => error.includes("does not match directory")),
  },
  {
    name: "short description fails",
    files: { ".claude/skills/drively-example/SKILL.md": skillMd({ description: "Too short." }) },
    expect: (result) => result.errors.some((error) => error.includes("too short")),
  },
  {
    name: "broken markdown link fails",
    files: { ".claude/skills/drively-example/SKILL.md": skillMd({ body: "See [details](references/missing.md)." }) },
    expect: (result) => result.errors.some((error) => error.includes("broken link")),
  },
  {
    name: "existing reference link passes",
    files: {
      ".claude/skills/drively-example/SKILL.md": skillMd({ body: "See [details](references/detail.md)." }),
      ".claude/skills/drively-example/references/detail.md": "Detail.",
    },
    expect: (result) => result.errors.length === 0,
  },
  {
    name: "missing referenced script fails",
    files: { ".claude/skills/drively-example/SKILL.md": skillMd({ body: "Run node scripts/claude/does-not-exist.mjs now." }) },
    expect: (result) => result.errors.some((error) => error.includes("missing script")),
  },
  {
    name: "existing referenced script passes",
    files: {
      ".claude/skills/drively-example/SKILL.md": skillMd({ body: "Run node scripts/claude/tool.mjs now." }),
      "scripts/claude/tool.mjs": "// tool",
    },
    expect: (result) => result.errors.length === 0,
  },
  {
    name: "unknown nx target fails",
    files: {
      ".claude/skills/drively-example/SKILL.md": skillMd({ body: "Run pnpm nx nonsense web to verify." }),
      "apps/web/project.json": JSON.stringify({ targets: { check: {}, test: {} } }),
    },
    expect: (result) => result.errors.some((error) => error.includes("unknown Nx target")),
  },
  {
    name: "known nx target passes",
    files: {
      ".claude/skills/drively-example/SKILL.md": skillMd({ body: "Run pnpm nx check web to verify." }),
      "apps/web/project.json": JSON.stringify({ targets: { check: {} } }),
    },
    expect: (result) => result.errors.length === 0,
  },
  {
    name: "infix form of a target Nx also owns fails",
    files: {
      ".claude/skills/drively-example/SKILL.md": skillMd({ body: "Run pnpm nx migrate backend first." }),
      "apps/backend/project.json": JSON.stringify({ targets: { migrate: {} } }),
    },
    expect: (result) => result.errors.some((error) => error.includes("pnpm nx run backend:migrate")),
  },
  {
    name: "explicit run form of the same target passes",
    files: {
      ".claude/skills/drively-example/SKILL.md": skillMd({ body: "Run pnpm nx run backend:migrate first." }),
      "apps/backend/project.json": JSON.stringify({ targets: { migrate: {} } }),
    },
    expect: (result) => result.errors.length === 0,
  },
  {
    name: "a target Nx does not own keeps the short form",
    files: {
      ".claude/skills/drively-example/SKILL.md": skillMd({ body: "Run pnpm nx check web to verify." }),
      "apps/web/project.json": JSON.stringify({ targets: { check: {} } }),
    },
    expect: (result) => result.errors.length === 0,
  },
  {
    name: "the explicit run form still catches a target that does not exist",
    files: {
      ".claude/skills/drively-example/SKILL.md": skillMd({ body: "Run pnpm nx run web:nonsense to verify." }),
      "apps/web/project.json": JSON.stringify({ targets: { check: {} } }),
    },
    expect: (result) => result.errors.some((error) => error.includes("unknown Nx target")),
  },
  {
    name: "oversized SKILL.md fails",
    files: { ".claude/skills/drively-example/SKILL.md": skillMd({ body: Array(220).fill("line").join("\n") }) },
    expect: (result) => result.errors.some((error) => error.includes("lines; keep it under")),
  },
  {
    name: "unexpected root file fails",
    files: {
      ".claude/skills/drively-example/SKILL.md": skillMd(),
      ".claude/skills/drively-example/example-output.md": "sample",
    },
    expect: (result) => result.errors.some((error) => error.includes("unexpected root file")),
  },
  {
    name: "nested reference directory fails",
    files: {
      ".claude/skills/drively-example/SKILL.md": skillMd(),
      ".claude/skills/drively-example/references/deep/more.md": "too deep",
    },
    expect: (result) => result.errors.some((error) => error.includes("nests deeper")),
  },
  {
    name: "reference linking to another reference fails",
    files: {
      ".claude/skills/drively-example/SKILL.md": skillMd(),
      ".claude/skills/drively-example/references/a.md": "See [b](references/b.md).",
      ".claude/skills/drively-example/references/b.md": "B.",
    },
    expect: (result) => result.errors.some((error) => error.includes("at most one reference level")),
  },
  {
    name: "duplicate skill names across roots fail",
    files: {
      ".claude/skills/drively-example/SKILL.md": skillMd(),
      "apps/web/.claude/skills/drively-example/SKILL.md": skillMd(),
    },
    expect: (result) => result.errors.some((error) => error.includes("duplicate skill name")),
  },
  {
    name: "near-identical triggers fail",
    files: {
      ".claude/skills/drively-alpha/SKILL.md": skillMd({
        name: "drively-alpha",
        description: "Use when changing Django backend serializers, permissions, containers and repository tests.",
      }),
      ".claude/skills/drively-beta/SKILL.md": skillMd({
        name: "drively-beta",
        description: "Use when changing Django backend serializers, permissions, containers and repository tests too.",
      }),
    },
    expect: (result) => result.errors.some((error) => error.includes("trigger overlap")),
  },
  {
    name: "distinct triggers pass",
    files: {
      ".claude/skills/drively-alpha/SKILL.md": skillMd({
        name: "drively-alpha",
        description: "Use when changing Django models, serializers, permissions or backend containers.",
      }),
      ".claude/skills/drively-beta/SKILL.md": skillMd({
        name: "drively-beta",
        description: "Use for Playwright browser verification of local Next.js routes and viewports.",
      }),
    },
    expect: (result) => result.errors.length === 0,
  },
  {
    name: "invalid allowed-tools entry fails",
    files: {
      ".claude/skills/drively-example/SKILL.md": skillMd({ extraFrontmatter: "allowed-tools: Read, Hammer\n" }),
    },
    expect: (result) => result.errors.some((error) => error.includes("'Hammer'")),
  },
];

let failed = 0;
for (const testCase of cases) {
  const root = makeRoot(testCase.files);
  try {
    const result = validateSkills({ root });
    const ok = testCase.expect(result);
    console.log(`${ok ? "PASS" : "FAIL"} ${testCase.name}`);
    if (!ok) {
      failed += 1;
      console.log(`  errors: ${JSON.stringify(result.errors)}`);
    }
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

const overlapIdentical = descriptionOverlap("alpha beta gamma delta", "alpha beta gamma delta");
const overlapDisjoint = descriptionOverlap("alpha beta gamma delta", "epsilon zeta theta iota");
if (overlapIdentical !== 1 || overlapDisjoint !== 0) {
  console.log("FAIL descriptionOverlap boundary values");
  failed += 1;
} else console.log("PASS descriptionOverlap boundary values");

if (failed) {
  console.error(`${failed} skill-validation test(s) failed`);
  process.exit(1);
}
console.log("All skill-validation tests passed");
