#!/usr/bin/env node
import { validatePolicyParity } from "./validate-policy-parity.mjs";

// Minimal stand-ins shaped like the real sources. Small enough to mutate one
// fact at a time, which is the only way to know the validator fails for the
// reason claimed rather than by accident.
const BASE = {
  capabilities: `
_MODULE_KEYS: dict[str, tuple[tuple[str, ...], tuple[str, ...]]] = {
    "lessons": (a, b),
    "chat": (c, ()),
}

_ACTION_KEYS: dict[str, tuple[str, ...]] = {
    "sign_lesson_documentation": x,
}
`,
  modules: `
SCHOOL_MODULES: tuple[SchoolModule, ...] = (
    SchoolModule(
        key="lessons",
        label="Lekcje",
        description="…",
        icon="CalendarDays",
        platforms=(WEB, MOBILE),
        is_accessible=lambda permissions: True,
    ),
    SchoolModule(
        key="operations",
        label="Operacje",
        description="…",
        icon="ClipboardList",
        platforms=(WEB,),
        is_accessible=lambda permissions: True,
    ),
)
`,
  webCapabilities: `
export type CapabilityModule = | 'lessons' | 'chat';
export type CapabilityAction = | 'sign_lesson_documentation';
`,
  webModules: `
export const schoolAreaPresentation: Record<SchoolAreaKey, SchoolAreaPresentation> = {
    lessons: { icon: CalendarDays, href: (schoolUuid) => routes.lessons.format({ schoolUuid }) },
    operations: { icon: ClipboardList, href: (schoolUuid) => routes.operations.format({ schoolUuid }) },
};
`,
  mobileCapabilities: `
export type CapabilityModule = | 'lessons' | 'chat';
export type CapabilityAction = | 'sign_lesson_documentation';
`,
  mobileModules: `
const SCHOOL_WORK_PRESENTATION: Record<string, SchoolWorkPresentation> = {
    lessons: { slug: 'zajecia', icon: CalendarDays },
};
`,
};

const run = (overrides = {}) => {
  const sources = { ...BASE, ...overrides };
  const byPath = {
    "apps/backend/apps/schools/capabilities.py": sources.capabilities,
    "apps/backend/apps/schools/modules.py": sources.modules,
    "apps/web/src/lib/work-permissions/access.ts": sources.webCapabilities,
    "apps/web/src/app/(dashboard)/szkoly/[slug]/_shared/lib/schoolAreaNavigationDefinitions.ts": sources.webModules,
    "apps/mobile/src/lib/permissions/capabilities.ts": sources.mobileCapabilities,
    "apps/mobile/src/features/schoolWork/sections.ts": sources.mobileModules,
  };
  return validatePolicyParity({ read: (relative) => byPath[relative] });
};

const cases = [
  {
    name: "aligned sources pass",
    overrides: {},
    expect: (result) => result.errors.length === 0 && result.modules === 2 && result.capabilities === 3,
  },
  {
    name: "a capability the client never names is reported",
    overrides: { webCapabilities: "export type CapabilityModule = | 'lessons';\nexport type CapabilityAction = | 'sign_lesson_documentation';\n" },
    expect: (result) => result.errors.some((error) => error.includes('web: the backend emits capability module "chat"')),
  },
  {
    name: "a capability the backend does not emit is reported as always-denied",
    overrides: { mobileCapabilities: "export type CapabilityModule = | 'lessons' | 'chat' | 'teoria';\nexport type CapabilityAction = | 'sign_lesson_documentation';\n" },
    expect: (result) => result.errors.some((error) => error.includes('mobile: CapabilityModule names "teoria"')),
  },
  {
    name: "an action drift is reported for the right client",
    overrides: { webCapabilities: "export type CapabilityModule = | 'lessons' | 'chat';\nexport type CapabilityAction = | 'sign_lesson_documentacja';\n" },
    expect: (result) =>
      result.errors.some((error) => error.includes('web: the backend emits action "sign_lesson_documentation"')) &&
      result.errors.some((error) => error.includes('web: CapabilityAction names "sign_lesson_documentacja"')) &&
      !result.errors.some((error) => error.startsWith("mobile:")),
  },
  {
    name: "a module placed on mobile with no section is reported",
    overrides: { mobileModules: "const SCHOOL_WORK_PRESENTATION: Record<string, SchoolWorkPresentation> = {\n    chat: { slug: 'czat', icon: MessageCircle },\n};\n" },
    expect: (result) =>
      result.errors.some((error) => error.includes('mobile: the registry places module "lessons"')) &&
      result.errors.some((error) => error.includes('mobile: a presentation entry for "chat"')),
  },
  {
    name: "a web-only module drawn on mobile is reported",
    overrides: {
      mobileModules:
        "const SCHOOL_WORK_PRESENTATION: Record<string, SchoolWorkPresentation> = {\n    lessons: { slug: 'zajecia', icon: CalendarDays },\n    operations: { slug: 'operacje', icon: ClipboardList },\n};\n",
    },
    expect: (result) => result.errors.some((error) => error.includes('mobile: module "operations" is drawable here')),
  },
  {
    name: "two platforms picking different icons for one module is reported",
    overrides: { mobileModules: "const SCHOOL_WORK_PRESENTATION: Record<string, SchoolWorkPresentation> = {\n    lessons: { slug: 'zajecia', icon: Calendar },\n};\n" },
    expect: (result) => result.errors.some((error) => error.includes("draws icon Calendar, while the registry picked CalendarDays")),
  },
];

let failed = 0;
for (const testCase of cases) {
  let result;
  try {
    result = run(testCase.overrides);
  } catch (error) {
    console.log(`FAIL ${testCase.name} (threw: ${error.message})`);
    failed += 1;
    continue;
  }
  if (testCase.expect(result)) {
    console.log(`PASS ${testCase.name}`);
  } else {
    console.log(`FAIL ${testCase.name}`);
    console.log(`  errors: ${JSON.stringify(result.errors)}`);
    failed += 1;
  }
}

// A validator whose extractors stopped matching must fail loudly instead of
// reporting a clean run over nothing.
for (const [name, overrides] of [
  ["capability registry", { capabilities: "# renamed away\n" }],
  ["module registry", { modules: "# renamed away\n" }],
  ["client union", { webCapabilities: "// renamed away\n" }],
  ["presentation map", { webModules: "// renamed away\n" }],
]) {
  let threw = false;
  try {
    run(overrides);
  } catch {
    threw = true;
  }
  if (threw) console.log(`PASS an unreadable ${name} throws instead of passing vacuously`);
  else {
    console.log(`FAIL an unreadable ${name} passed vacuously`);
    failed += 1;
  }
}

if (failed) {
  console.error(`${failed} policy-parity test(s) failed`);
  process.exit(1);
}
console.log("All policy-parity tests passed");
