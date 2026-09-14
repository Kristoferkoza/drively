#!/usr/bin/env node
import { validatePolicyParity } from "./validate-policy-parity.mjs";

// Minimal stand-ins shaped like the real sources. Small enough to mutate one
// fact at a time, which is the only way to know the validator fails for the
// reason claimed rather than by accident.
const BASE = {
  permissions: `
WORK_PERMISSION_LABELS = {
    "canTeachLessons": "…",
    "canViewLessons": "…",
}
`,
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
  webPermissions: `
export const workPermissionsSchema = z.object({
    canTeachLessons: z.boolean(),
    canViewLessons: z.boolean(),
});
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
  mobilePermissions: `
export const WORK_PERMISSION_KEYS = [
    'canTeachLessons',
    'canViewLessons',
] as const;
`,
};

const run = (overrides = {}) => {
  const sources = { ...BASE, ...overrides };
  const byPath = {
    "apps/backend/apps/schools/permissions.py": sources.permissions,
    "apps/backend/apps/schools/capabilities.py": sources.capabilities,
    "apps/backend/apps/schools/modules.py": sources.modules,
    "apps/web/src/lib/work-permissions/access.ts": sources.webCapabilities,
    "apps/web/src/app/(dashboard)/szkoly/[slug]/shared/lib/school-area-navigation-definitions.ts": sources.webModules,
    "apps/web/src/lib/work-permissions/schemas.ts": sources.webPermissions,
    "apps/mobile/src/lib/permissions/capabilities.ts": sources.mobileCapabilities,
    "apps/mobile/src/lib/permissions/workPermissions.ts": sources.mobilePermissions,
    "apps/mobile/src/features/schoolWork/sections.ts": sources.mobileModules,
  };
  // An unmapped source used to arrive as `undefined` and die inside an
  // extractor, which reads like a validator bug instead of a missing fixture.
  return validatePolicyParity({
    read: (relative) => {
      if (!(relative in byPath)) throw new Error(`no fixture for ${relative}: the validator reads a source this test never stands in for`);
      return byPath[relative];
    },
  });
};

const cases = [
  {
    name: "aligned sources pass",
    overrides: {},
    expect: (result) => result.errors.length === 0 && result.modules === 2 && result.capabilities === 3 && result.permissions === 2,
  },
  {
    name: "a permission the backend defines and a client drops is reported",
    overrides: { webPermissions: "export const workPermissionsSchema = z.object({\n    canTeachLessons: z.boolean(),\n});\n" },
    expect: (result) =>
      result.errors.some((error) => error.includes('web: the backend defines permission "canViewLessons"')) &&
      !result.errors.some((error) => error.startsWith("mobile:")),
  },
  {
    name: "a permission only a client knows is reported as a key no gate reads",
    overrides: { mobilePermissions: "export const WORK_PERMISSION_KEYS = [\n    'canTeachLessons',\n    'canViewLessons',\n    'canDoMagic',\n] as const;\n" },
    expect: (result) => result.errors.some((error) => error.includes('mobile: this client knows permission "canDoMagic"')),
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
  ["permission registry", { permissions: "# renamed away\n" }],
  ["web permission list", { webPermissions: "// renamed away\n" }],
  ["mobile permission list", { mobilePermissions: "// renamed away\n" }],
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
