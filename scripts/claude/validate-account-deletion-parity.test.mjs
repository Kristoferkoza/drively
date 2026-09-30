#!/usr/bin/env node
import {
  extractRule,
  validateAccountDeletionParity,
} from "./validate-account-deletion-parity.mjs";

let failed = 0;
function check(name, ok, detail = "") {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${ok ? "" : ` ${detail}`}`);
  if (!ok) failed += 1;
}

const rule = (body, indent = "    ") => `
export const canSubmitAccountDeletion = ({
${indent}confirmation,
}: {
${indent}confirmation: string;
}): boolean =>
${indent}${body};
`;
const phrase = (value) => `export const DELETE_ACCOUNT_CONFIRM_PHRASE = '${value}';\n`;

const BODY = "confirmation === DELETE_ACCOUNT_CONFIRM_PHRASE";

const same = validateAccountDeletionParity({
  webRule: rule(BODY),
  webPhrase: phrase("USUŃ KONTO"),
  mobile: phrase("USUŃ KONTO") + rule(BODY, "  "),
});
check("the same rule and phrase, indented differently, pass", same.ok, same.errors.join());

const drifted = validateAccountDeletionParity({
  webRule: rule(BODY),
  webPhrase: phrase("USUŃ KONTO"),
  mobile: phrase("USUŃ KONTO") + rule("confirmation.trim() === DELETE_ACCOUNT_CONFIRM_PHRASE"),
});
check("a different rule fails", !drifted.ok);

const renamed = validateAccountDeletionParity({
  webRule: rule(BODY),
  webPhrase: phrase("USUŃ KONTO"),
  mobile: phrase("USUN KONTO") + rule(BODY),
});
check("a different phrase fails", !renamed.ok);

let threw = false;
try {
  extractRule("export const somethingElse = () => true;", "fixture.ts");
} catch {
  threw = true;
}
check("a missing rule is an error, not a pass", threw);

process.exitCode = failed ? 1 : 0;
