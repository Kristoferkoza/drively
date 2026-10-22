#!/usr/bin/env node
import { validateLegalVersionParity } from "./validate-legal-version-parity.mjs";

let failed = 0;
function check(name, ok, detail = "") {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${ok ? "" : ` ${detail}`}`);
  if (!ok) failed += 1;
}

const legal = (terms, privacy) =>
  [
    'TERMS_DOCUMENT = "terms"',
    `CURRENT_TERMS_VERSION = "${terms}"`,
    `CURRENT_PRIVACY_VERSION = "${privacy}"`,
    'MARKETING_CONSENT_VERSION = "9.9"',
  ].join("\n");
const content = (meta, version) =>
  `export const ${meta}: LegalDocumentMeta = {\n    title: 'Dokument',\n    version: '${version}',\n    updatedAt: '2026-10-15',\n};\n`;

const run = (overrides = {}) =>
  validateLegalVersionParity({
    legal: legal("1.3", "1.2"),
    terms: content("termsMeta", "1.3"),
    privacy: content("privacyPolicyMeta", "1.2"),
    ...overrides,
  });

const hasError = (result, fragment) => result.errors.some((error) => error.includes(fragment));

check("accepts matching versions", run().errors.length === 0, JSON.stringify(run().errors));
check("reads both sides", run().versions.terms.backend === "1.3" && run().versions.privacy.web === "1.2");

// The drift this exists for: the backend raised the terms, the page still renders the old text.
const backendOnly = run({ legal: legal("1.4", "1.2") });
check("rejects terms raised only in the backend", hasError(backendOnly, "CURRENT_TERMS_VERSION = 1.4"), JSON.stringify(backendOnly.errors));
check("names only the drifted document", backendOnly.errors.length === 1, JSON.stringify(backendOnly.errors));

const webOnly = run({ privacy: content("privacyPolicyMeta", "1.3") });
check("rejects privacy raised only on the web", hasError(webOnly, "privacyPolicyMeta.version 1.3"), JSON.stringify(webOnly.errors));

// A version further down the file must not be read as the document's.
const otherObject = run({ terms: `const draftMeta = { version: '2.0' };\n${content("termsMeta", "1.3")}` });
check("reads the version of the named meta object", otherObject.errors.length === 0, JSON.stringify(otherObject.errors));

const unparsed = run({ legal: 'CURRENT_TERMS_VERSION = get_version("terms")\nCURRENT_PRIVACY_VERSION = "1.2"' });
check("refuses to guess when a constant stops being a literal", hasError(unparsed, "expected CURRENT_TERMS_VERSION"), JSON.stringify(unparsed.errors));

const renamed = run({ privacy: content("privacyMeta", "1.2") });
check("refuses to guess when the meta object is renamed", hasError(renamed, "privacyPolicyMeta.version missing"), JSON.stringify(renamed.errors));

console.log(failed === 0 ? "validate-legal-version-parity: all checks passed" : `validate-legal-version-parity: ${failed} failed`);
process.exit(failed === 0 ? 0 : 1);
