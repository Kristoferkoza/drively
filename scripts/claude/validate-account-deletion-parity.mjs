#!/usr/bin/env node
// When the account deletion button unlocks is one rule in two apps that share no
// module: `canSubmitAccountDeletion` and the phrase it checks must match, whitespace aside.
// Usage: node scripts/claude/validate-account-deletion-parity.mjs [--json]
import { readRepoFile, runValidator } from "./validator-cli.mjs";

const SOURCES = {
  webRule: "apps/web/src/app/(dashboard)/profil/akcje/lib/can-delete-account.ts",
  webPhrase: "apps/web/src/app/(dashboard)/profil/akcje/lib/constants.ts",
  mobile: "apps/mobile/src/features/account/security.ts",
};

/** The declaration from `export const canSubmitAccountDeletion` to the `;` that ends its body. */
export function extractRule(text, file) {
  const start = text.indexOf("export const canSubmitAccountDeletion");
  if (start < 0) throw new Error(`no canSubmitAccountDeletion in ${file}`);

  const arrow = text.indexOf("=>", start);
  const end = arrow < 0 ? -1 : text.indexOf(";", arrow);
  if (end < 0) throw new Error(`canSubmitAccountDeletion in ${file} has no body`);
  return text.slice(start, end + 1);
}

export function extractPhrase(text, file) {
  const match = /DELETE_ACCOUNT_CONFIRM_PHRASE = '([^']*)'/.exec(text);
  if (!match) throw new Error(`no DELETE_ACCOUNT_CONFIRM_PHRASE in ${file}`);
  return match[1];
}

/** Whitespace differs with each app's printWidth; the rule must not. */
const normalize = (source) => source.replace(/\s+/g, " ").trim();

export function validateAccountDeletionParity({ webRule, webPhrase, mobile }) {
  const errors = [];
  const web = normalize(extractRule(webRule, SOURCES.webRule));
  const app = normalize(extractRule(mobile, SOURCES.mobile));
  if (web !== app) {
    errors.push(`canSubmitAccountDeletion differs:\n  web:    ${web}\n  mobile: ${app}`);
  }

  const phraseWeb = extractPhrase(webPhrase, SOURCES.webPhrase);
  const phraseApp = extractPhrase(mobile, SOURCES.mobile);
  if (phraseWeb !== phraseApp) {
    errors.push(`DELETE_ACCOUNT_CONFIRM_PHRASE differs: web "${phraseWeb}", mobile "${phraseApp}"`);
  }

  return { ok: errors.length === 0, errors };
}

runValidator(
  import.meta.url,
  () =>
    validateAccountDeletionParity({
      webRule: readRepoFile(SOURCES.webRule),
      webPhrase: readRepoFile(SOURCES.webPhrase),
      mobile: readRepoFile(SOURCES.mobile),
    }),
  (result) => `ACCOUNT_DELETION_PARITY errors=${result.errors.length}`,
);
