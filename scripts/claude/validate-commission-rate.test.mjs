#!/usr/bin/env node
import { validateCommissionRate } from "./validate-commission-rate.mjs";

let failed = 0;
function check(name, ok, detail = "") {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${ok ? "" : ` ${detail}`}`);
  if (!ok) failed += 1;
}

const product = (percent) =>
  `## 2. Model biznesowy\n\n1. Główny przychód: prowizja ${percent}% pełnej ceny kursu kupionego przez Drively,\n   pobierana w całości z zaliczki.\n`;
const constants = (course, service = course) =>
  [
    'COURSE_ENROLLMENT_COMMISSION_RATE = Decimal("' + course + '")',
    'SCHOOL_SERVICE_COMMISSION_RATE = Decimal("' + service + '")',
    'DRIVER_ZONE_MATERIAL_COMMISSION_RATE = Decimal("10.00")',
  ].join("\n");
const acceptedAdr = "Data: 2026-07-21. Status: **przyjęte 2026-07-21** (merge #139).";
const proposedAdr = "Data: 2026-07-21. Status: **proponowane — decyzja właściciela**.";

const run = (overrides = {}) =>
  validateCommissionRate({
    product: product("5"),
    constants: constants("5.00"),
    adr: acceptedAdr,
    ...overrides,
  });

const hasError = (result, fragment) => result.errors.some((error) => error.includes(fragment));

check("accepts code that charges the documented rate", run().errors.length === 0, JSON.stringify(run().errors));
check("reads the rate from the document", run().rate === 5);

// The exact drift this file exists for: the document said 5, the code said 1.50.
const drifted = run({ constants: constants("1.50") });
check("rejects a rate the document does not promise", hasError(drifted, "obiecuje 5%"), JSON.stringify(drifted.errors));
check("names both charged constants", drifted.errors.length === 2, JSON.stringify(drifted.errors));

const oneSided = run({ constants: constants("5.00", "1.50") });
check("rejects a school service charged differently", hasError(oneSided, "SCHOOL_SERVICE_COMMISSION_RATE"));

const missing = run({ constants: 'COURSE_ENROLLMENT_COMMISSION_RATE = "5.00"' });
check("rejects a constant that no longer parses", hasError(missing, "w oczekiwanej postaci"));

const noSentence = run({ product: "## 2. Model biznesowy\n\nProwizja jest ustalana indywidualnie.\n" });
check("refuses to guess when the document stops stating a rate", hasError(noSentence, "jedno źródło"));
check("reports no rate when the document has none", noSentence.rate === null);

// A decision the code already acts on is accepted, or the code is premature.
const proposed = run({ adr: proposedAdr });
check("rejects an ADR still marked as proposed", hasError(proposed, "proponowane"), JSON.stringify(proposed.errors));

// A comma is how Polish writes a fraction, and the document is Polish.
const fractional = run({ product: product("2,5"), constants: constants("2.50") });
check("accepts a fractional rate written with a comma", fractional.errors.length === 0, JSON.stringify(fractional.errors));

console.log(failed === 0 ? "validate-commission-rate: all checks passed" : `validate-commission-rate: ${failed} failed`);
process.exit(failed === 0 ? 0 : 1);
