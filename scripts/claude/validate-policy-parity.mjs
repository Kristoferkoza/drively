#!/usr/bin/env node
// SHELL-02: cross-language parity between the backend policy source and the two
// clients that consume it.
//
// Since ABAC-04/SHELL-01 the backend is the only place that decides which
// permission keys a capability needs and which modules the panel has. What the
// clients still hold is a *vocabulary*: capability name literals and a
// per-module presentation entry. Those are exactly the things that can drift
// without anything failing, a renamed capability reads as denied (fail-closed,
// so a feature silently disappears), and a module with no presentation entry is
// silently skipped. Neither shows up in a type-check, a pytest run, or a Jest
// run, because no single language sees both sides.
//
// This validator is the only place that does. It reads all three trees on the
// host and refuses to pass on a mismatch, including a mismatch of the *icon*
// each platform picked for a module, which is how "CarFront" and "Car" ended up
// on the same tile before SHELL-01.
//
// Usage:
//   node scripts/claude/validate-policy-parity.mjs [--json]
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const SOURCES = {
  permissions: "apps/backend/apps/schools/permissions.py",
  capabilities: "apps/backend/apps/schools/capabilities.py",
  modules: "apps/backend/apps/schools/modules.py",
  webCapabilities: "apps/web/src/lib/work-permissions/access.ts",
  webModules: "apps/web/src/app/(dashboard)/szkoly/[slug]/shared/lib/school-area-navigation-definitions.ts",
  mobileCapabilities: "apps/mobile/src/lib/permissions/capabilities.ts",
  webPermissions: "apps/web/src/lib/work-permissions/schemas.ts",
  mobilePermissions: "apps/mobile/src/lib/permissions/workPermissions.ts",
  mobileModules: "apps/mobile/src/features/schoolWork/sections.ts",
};

// A regex that matches nothing turns this validator into a tautology that
// passes forever, so every extractor is required to find something.
function requireMatches(values, what, file) {
  if (!values.length) {
    throw new Error(`found no ${what} in ${file}: the extraction pattern stopped matching, fix the validator`);
  }
  return values;
}

function block(text, header, file, what) {
  const start = text.indexOf(header);
  if (start === -1) throw new Error(`found no "${header}" in ${file}: ${what}`);
  const end = text.indexOf("\n}", start);
  return text.slice(start, end === -1 ? undefined : end);
}

export function backendCapabilities(text, file = SOURCES.capabilities) {
  const keysOf = (header) =>
    requireMatches(
      [...block(text, header, file, "rejestr capabilities").matchAll(/^\s{4}"([a-z_]+)":/gm)].map((match) => match[1]),
      `kluczy w ${header}`,
      file,
    );

  return {
    modules: keysOf("_MODULE_KEYS"),
    actions: keysOf("_ACTION_KEYS"),
  };
}

export function backendModules(text, file = SOURCES.modules) {
  const entries = [...text.matchAll(/SchoolModule\(\s*\n\s*key="([a-z]+)",[\s\S]*?icon="([A-Za-z0-9]+)",[\s\S]*?platforms=\(([^)]*)\)/g)].map(
    ([, key, icon, platforms]) => ({
      key,
      icon,
      platforms: [...platforms.matchAll(/\b(WEB|MOBILE)\b/g)].map((match) => match[1].toLowerCase()),
    }),
  );
  return requireMatches(entries, "SchoolModule entries", file);
}

// `| 'lessons'` members of a TypeScript union.
export function unionMembers(text, typeName, file) {
  const start = text.indexOf(`export type ${typeName} =`);
  if (start === -1) throw new Error(`found no type ${typeName} in ${file}`);
  const end = text.indexOf(";", start);
  const body = text.slice(start, end === -1 ? undefined : end);
  return requireMatches(
    [...body.matchAll(/'([a-z_]+)'/g)].map((match) => match[1]),
    `${typeName} members`,
    file,
  );
}

// `key: { icon: Something, ... }` / `key: { slug: '…', icon: Something }`.
export function presentationIcons(text, mapName, file) {
  const start = text.indexOf(mapName);
  if (start === -1) throw new Error(`found no map ${mapName} in ${file}`);
  const body = text.slice(start);
  const entries = [...body.matchAll(/^\s{4}([a-z]+):\s*\{[^{}]*?icon:\s*([A-Za-z0-9]+)/gm)].map(([, key, icon]) => ({ key, icon }));
  return requireMatches(entries, `presentation entries in ${mapName}`, file);
}

const missing = (expected, actual) => expected.filter((item) => !actual.includes(item));

// The permission keys themselves, which the capability check above never sees.
// A key the backend adds and a client does not know is silently dropped by both
// clients (mobile's schema rebuilds the map from its own list; the web schema
// simply has no field for it), so it can never be granted and never appears on
// any screen: a permission that exists in the database and nowhere a person can
// reach it. The reverse is a control that writes a key no gate reads.
export function backendPermissionKeys(text, file = SOURCES.permissions) {
  return requireMatches(
    [...block(text, "WORK_PERMISSION_LABELS = {", file, "permission dictionary").matchAll(/^\s{4}"(can\w+)":/gm)].map(
      (match) => match[1],
    ),
    "permission keys",
    file,
  );
}

export function clientPermissionKeys(text, file) {
  return requireMatches(
    [...text.matchAll(/^\s{4}'?(can[A-Za-z]+)'?[,:]/gm)].map((match) => match[1]),
    "permission keys",
    file,
  );
}

export function validatePolicyParity({ root = process.cwd(), read } = {}) {
  const load = read ?? ((relative) => fs.readFileSync(path.join(root, relative), "utf8"));
  const errors = [];
  const text = Object.fromEntries(Object.entries(SOURCES).map(([name, relative]) => [name, load(relative)]));

  // 0. Permission keys: a key only one side knows can never be granted.
  const backendKeys = backendPermissionKeys(text.permissions);
  for (const [client, source, file] of [
    ["web", text.webPermissions, SOURCES.webPermissions],
    ["mobile", text.mobilePermissions, SOURCES.mobilePermissions],
  ]) {
    const clientKeys = clientPermissionKeys(source, file);
    for (const name of missing(backendKeys, clientKeys)) {
      errors.push(`${client}: the backend defines permission "${name}", which this client drops, so nobody can grant it (${file})`);
    }
    for (const name of missing(clientKeys, backendKeys)) {
      errors.push(`${client}: this client knows permission "${name}", which the backend never defines, so the control writes a key no gate reads (${file})`);
    }
  }

  // 1. Capability vocabulary: both clients name exactly what the backend emits.
  const backend = backendCapabilities(text.capabilities);
  for (const [client, source, file] of [
    ["web", text.webCapabilities, SOURCES.webCapabilities],
    ["mobile", text.mobileCapabilities, SOURCES.mobileCapabilities],
  ]) {
    const clientModules = unionMembers(source, "CapabilityModule", file);
    const clientActions = unionMembers(source, "CapabilityAction", file);

    for (const name of missing(backend.modules, clientModules)) {
      errors.push(`${client}: the backend emits capability module "${name}", but CapabilityModule does not name it (${file})`);
    }
    for (const name of missing(clientModules, backend.modules)) {
      errors.push(`${client}: CapabilityModule names "${name}", which the backend never emits, so the check always denies (${file})`);
    }
    for (const name of missing(backend.actions, clientActions)) {
      errors.push(`${client}: the backend emits action "${name}", but CapabilityAction does not name it (${file})`);
    }
    for (const name of missing(clientActions, backend.actions)) {
      errors.push(`${client}: CapabilityAction names "${name}", which the backend never emits, so the check always denies (${file})`);
    }
  }

  // 2. Module registry: every module the registry places on a platform is
  //    drawable there, no client routes a module the registry dropped, and the
  //    icon is the one the registry picked.
  const registry = backendModules(text.modules);
  const clients = [
    ["web", presentationIcons(text.webModules, "schoolAreaPresentation", SOURCES.webModules), SOURCES.webModules],
    ["mobile", presentationIcons(text.mobileModules, "SCHOOL_WORK_PRESENTATION", SOURCES.mobileModules), SOURCES.mobileModules],
  ];

  for (const [platform, presentation, file] of clients) {
    const byKey = new Map(presentation.map((entry) => [entry.key, entry.icon]));

    for (const module of registry) {
      const placed = module.platforms.includes(platform);
      const drawn = byKey.has(module.key);

      if (placed && !drawn) {
        errors.push(`${platform}: the registry places module "${module.key}" on this platform, but nothing draws it (${file})`);
      }
      if (!placed && drawn) {
        errors.push(`${platform}: module "${module.key}" is drawable here, although the registry does not place it on this platform (${file})`);
      }
      if (drawn && byKey.get(module.key) !== module.icon) {
        errors.push(`${platform}: module "${module.key}" draws icon ${byKey.get(module.key)}, while the registry picked ${module.icon} (${file})`);
      }
    }

    for (const key of byKey.keys()) {
      if (!registry.some((module) => module.key === key)) {
        errors.push(`${platform}: a presentation entry for "${key}", which the module registry does not contain (${file})`);
      }
    }
  }

  return {
    errors,
    permissions: backendKeys.length,
    capabilities: backend.modules.length + backend.actions.length,
    modules: registry.length,
  };
}

function main() {
  const json = process.argv.includes("--json");
  let result;
  try {
    result = validatePolicyParity({ root: process.cwd() });
  } catch (error) {
    console.error(`ERROR: ${error.message}`);
    process.exitCode = 1;
    return;
  }

  if (json) {
    console.log(JSON.stringify(result, null, 2));
  } else {
    for (const error of result.errors) console.error(`ERROR: ${error}`);
    console.log(`POLICY_PARITY permissions=${result.permissions} capabilities=${result.capabilities} modules=${result.modules} errors=${result.errors.length}`);
  }
  if (result.errors.length) process.exitCode = 1;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
