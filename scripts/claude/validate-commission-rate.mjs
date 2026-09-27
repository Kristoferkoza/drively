#!/usr/bin/env node
// The commission rate has one source (PRODUCT.md §2) and the code must agree with it; this lives
// here because the backend container sees only `apps/backend`, not the document.
// Usage: node scripts/claude/validate-commission-rate.mjs [--json]
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");

export const SOURCES = {
  product: "PRODUCT.md",
  constants: "apps/backend/apps/payments/constants.py",
  adr: "docs/backlog/finanse/adr-2026-07-21-model-prowizji.md",
};

// "Główny przychód: prowizja 5% pełnej ceny kursu" - the sentence that decides it.
const DOCUMENTED_RATE = /prowizja (\d+(?:[.,]\d+)?)% pełnej ceny kursu/;
const CONSTANT_RATE = (name) => new RegExp(`^${name} = Decimal\\("(\\d+(?:\\.\\d+)?)"\\)`, "m");
const CHARGED_CONSTANTS = ["COURSE_ENROLLMENT_COMMISSION_RATE", "SCHOOL_SERVICE_COMMISSION_RATE"];
// An ADR still marked as proposed is a decision nobody may build on, which is
// exactly what the code did while charging a third number.
const PROPOSED_ADR = /Status:\s*\*\*proponowane/;

const asNumber = (text) => Number(String(text).replace(",", "."));

export function validateCommissionRate({ product, constants, adr }) {
  const errors = [];
  const documented = DOCUMENTED_RATE.exec(product);

  if (!documented) {
    errors.push(
      `${SOURCES.product}: no commission sentence found ("prowizja N% pełnej ceny kursu"). ` +
        "The rate has a single source; if the sentence moved, move the rule with it.",
    );
    return { errors, rate: null };
  }

  const rate = asNumber(documented[1]);
  for (const name of CHARGED_CONSTANTS) {
    const found = CONSTANT_RATE(name).exec(constants);
    if (!found) {
      errors.push(`${SOURCES.constants}: constant ${name} missing in the expected Decimal("N.NN") form`);
    } else if (asNumber(found[1]) !== rate) {
      errors.push(
        `${SOURCES.constants}: ${name} = ${found[1]} while ${SOURCES.product} promises ${rate}%`,
      );
    }
  }

  if (PROPOSED_ADR.test(adr)) {
    errors.push(
      `${SOURCES.adr}: status still „proponowane" while the code already charges the rate. ` +
        "A decision the code stands on is accepted, or the code is not there.",
    );
  }

  return { errors, rate };
}

function read(relative) {
  return fs.readFileSync(path.join(repoRoot, relative), "utf8");
}

function main(argv) {
  const result = validateCommissionRate({
    product: read(SOURCES.product),
    constants: read(SOURCES.constants),
    adr: read(SOURCES.adr),
  });

  if (argv.includes("--json")) {
    console.log(JSON.stringify(result, null, 2));
  } else {
    for (const error of result.errors) console.error(`ERROR: ${error}`);
    console.log(`COMMISSION_RATE rate=${result.rate}% errors=${result.errors.length}`);
  }
  return result.errors.length === 0 ? 0 : 1;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try { process.exit(main(process.argv.slice(2))); } catch (error) {
    console.error(`ERROR: ${error.message}`);
    process.exit(1);
  }
}
