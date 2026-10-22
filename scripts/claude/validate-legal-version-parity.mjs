#!/usr/bin/env node
// The backend decides which legal text is current and the web renders it with its own number; a
// one-sided bump refuses every consent or records one for a text nobody saw (art. 7(1) GDPR).
// Usage: node scripts/claude/validate-legal-version-parity.mjs
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");

export const SOURCES = {
  legal: "apps/backend/apps/users/legal.py",
  terms: "apps/web/src/app/(landing)/regulamin/lib/content.tsx",
  privacy: "apps/web/src/app/(landing)/polityka-prywatnosci/lib/content.tsx",
};

const DOCUMENTS = [
  { source: "terms", constant: "CURRENT_TERMS_VERSION", meta: "termsMeta" },
  { source: "privacy", constant: "CURRENT_PRIVACY_VERSION", meta: "privacyPolicyMeta" },
];

const backendVersion = (constant) => new RegExp(`^${constant} = "([^"]+)"$`, "m");
const webVersion = (meta) => new RegExp(`export const ${meta}\\b[\\s\\S]*?\\bversion:\\s*['"]([^'"]+)['"]`);

export function validateLegalVersionParity(texts) {
  const errors = [];
  const versions = {};

  for (const { source, constant, meta } of DOCUMENTS) {
    const backend = backendVersion(constant).exec(texts.legal)?.[1];
    const web = webVersion(meta).exec(texts[source])?.[1];
    if (!backend) errors.push(`${SOURCES.legal}: ${constant} missing in the expected ${constant} = "N.N" form`);
    if (!web) errors.push(`${SOURCES[source]}: ${meta}.version missing`);
    if (backend && web && backend !== web) {
      errors.push(
        `${SOURCES.legal}: ${constant} = ${backend} while ${SOURCES[source]} renders ${meta}.version ${web}. ` +
          "Raise both in one change.",
      );
    }
    versions[source] = { backend: backend ?? null, web: web ?? null };
  }

  return { errors, versions };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const texts = Object.fromEntries(
    Object.entries(SOURCES).map(([key, file]) => [key, fs.readFileSync(path.join(repoRoot, file), "utf8")]),
  );
  const { errors, versions } = validateLegalVersionParity(texts);
  for (const error of errors) console.error(`ERROR: ${error}`);
  console.log(`LEGAL_VERSIONS terms=${versions.terms.backend} privacy=${versions.privacy.backend} errors=${errors.length}`);
  process.exit(errors.length === 0 ? 0 : 1);
}
