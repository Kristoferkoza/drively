#!/usr/bin/env node
// Tests for the print template parity validator. A plain Node script, non-zero
// exit on failure.
import assert from 'node:assert/strict';

import {
    checkParity,
    pythonConstant,
    tsConstant,
} from './validate-print-template-parity.mjs';

let failures = 0;
function test(name, fn) {
    try {
        fn();
        console.log(`PASS ${name}`);
    } catch (err) {
        failures++;
        console.error(`FAIL ${name}: ${err.message}`);
    }
}

const NOTICE = 'układ roboczy v1 (2026-07) — oczekuje na potwierdzenie praktyków OSK';
const py = (notice = NOTICE) => `WORKING_LAYOUT_NOTICE = "${notice}"\n`;
const ts = (notice = NOTICE) =>
    `export const PRINT_WORKING_LAYOUT_NOTICE =\n    '${notice}';\n`;

test('reads a plain Python constant', () => {
    assert.equal(pythonConstant(py(), 'WORKING_LAYOUT_NOTICE'), NOTICE);
});

// The backend wrote this sentence as parenthesised parts before it moved to one
// place, and it may well go back to that shape when the version bumps.
test('reads a Python constant split across parenthesised parts', () => {
    const source =
        'WORKING_LAYOUT_NOTICE = (\n    "układ roboczy v1 (2026-07) — "\n    "oczekuje na potwierdzenie praktyków OSK"\n)\n';
    assert.equal(pythonConstant(source, 'WORKING_LAYOUT_NOTICE'), NOTICE);
});

test('reads a TypeScript constant wrapped onto the next line', () => {
    assert.equal(tsConstant(ts(), 'PRINT_WORKING_LAYOUT_NOTICE'), NOTICE);
});

test('accepts two runtimes carrying the same sentence', () => {
    assert.deepEqual(checkParity(py(), ts()), []);
});

test('reports a sentence that drifted by one word', () => {
    const errors = checkParity(
        py(),
        ts('układ roboczy v2 (2026-07) — oczekuje na potwierdzenie praktyków OSK'),
    );
    assert.equal(errors.length, 1);
    assert.match(errors[0], /differs between the runtimes/);
});

test('reports a diacritic quietly lost on one side', () => {
    const errors = checkParity(
        py(),
        ts('uklad roboczy v1 (2026-07) — oczekuje na potwierdzenie praktykow OSK'),
    );
    assert.equal(errors.length, 1);
});

test('reports a missing constant instead of passing silently', () => {
    assert.match(checkParity('', ts())[0], /did not find WORKING_LAYOUT_NOTICE/);
    assert.match(
        checkParity(py(), '')[0],
        /did not find PRINT_WORKING_LAYOUT_NOTICE/,
    );
});

// The whole point of the sentence is that nothing here claims compliance.
test('rejects calling a draft layout compliant', () => {
    const errors = checkParity(`${py()}LABEL = "oznaczony jako zgodny"\n`, ts());
    assert.equal(errors.length, 1);
    assert.match(errors[0], /calls the working layout confirmed/);
});

test('still accepts the contract wording, which negates it', () => {
    const errors = checkParity(
        `${py()}LEGAL = "projekt do weryfikacji prawnej, nieoznaczony jako zgodny"\n`,
        ts(),
    );
    assert.deepEqual(errors, []);
});

if (failures) {
    console.error(`\n${failures} test(s) failed`);
    process.exit(1);
}
console.log('\nAll tests passed');
