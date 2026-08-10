#!/usr/bin/env node
// Tests for the long-dash guard. A plain Node script, non-zero exit on failure.
import assert from 'node:assert/strict';

import { ALLOWED, EM_DASH, findDashes, isValueNotProse } from './validate-no-em-dash.mjs';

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

test('catches a dash used as punctuation in a comment', () => {
    const found = findDashes(`// the backend decides ${EM_DASH} not the panel\n`);
    assert.equal(found.length, 1);
    assert.equal(found[0].line, 1);
});

test('catches one in Polish product copy', () => {
    const found = findDashes(`const label = 'Finanse ${EM_DASH} wpłaty i wypłaty';\n`);
    assert.equal(found.length, 1);
});

test('counts two on the same line', () => {
    const found = findDashes(`a ${EM_DASH} b ${EM_DASH} c\n`);
    assert.equal(found.length, 2);
});

test('reports the line number, not just the count', () => {
    const found = findDashes(`first\nsecond\nthird ${EM_DASH} fourth\n`);
    assert.deepEqual(
        found.map((hit) => hit.line),
        [3],
    );
});

// The three shapes where the dash is a value. Getting these wrong would either
// corrupt a queue column or put a comma where a table says "nothing here".
test('leaves a JSX empty-cell marker alone', () => {
    assert.equal(findDashes(`{entry.name || '${EM_DASH}'}\n`).length, 0);
});

test('leaves a markdown table sentinel alone', () => {
    assert.equal(
        findDashes(`| L26-X | P0 | ${EM_DASH} | ${EM_DASH} | nie |\n`).length,
        0,
    );
});

test('still catches prose inside a table cell', () => {
    const found = findDashes(
        `| L26-X | opis zadania ${EM_DASH} z pauzą | ${EM_DASH} |\n`,
    );
    assert.equal(found.length, 1);
});

test('isValueNotProse is about the neighbours, not the whole line', () => {
    const line = `| ${EM_DASH} |`;
    assert.equal(isValueNotProse(line, line.indexOf(EM_DASH)), true);
    const prose = `tekst ${EM_DASH} dalej`;
    assert.equal(isValueNotProse(prose, prose.indexOf(EM_DASH)), false);
});

// The first version of the check asked only for "a quote-ish character on each
// side", and this heading walked straight through it: a closing quote on the left,
// a backtick on the right, a sentence dash in between.
test('a closing quote and a backtick are not a matching pair', () => {
    const heading = `### 14. Plakietka mówi "1 nieprzeczytanych" ${EM_DASH} \`UWAGA\``;
    assert.equal(findDashes(`${heading}\n`).length, 1);
});

test('a delimiter has to match its own kind', () => {
    for (const [open, close] of [
        ["'", '"'],
        ['`', "'"],
        ['|', '"'],
    ]) {
        const line = `${open} ${EM_DASH} ${close}`;
        assert.equal(
            isValueNotProse(line, line.indexOf(EM_DASH)),
            false,
            `${open}${close} should not count as a pair`,
        );
    }
});

test('JSX text between tags counts, quotes count when they match', () => {
    for (const line of [`>${EM_DASH}<`, `'${EM_DASH}'`, `"${EM_DASH}"`]) {
        assert.equal(
            isValueNotProse(line, line.indexOf(EM_DASH)),
            true,
            `${line} is a value`,
        );
    }
});

test('never looks at the en dash, which is correct in a range', () => {
    assert.equal(findDashes('godziny 08:00–20:00, kategorie 2–5\n').length, 0);
});

// The allowlist is the one place an exception may hide, so it states its reason.
test('every allowed file carries a reason', () => {
    assert.ok(ALLOWED.size > 0);
    for (const [file, reason] of ALLOWED) {
        assert.ok(file.length > 0, 'empty path in the allowlist');
        assert.ok(
            reason && reason.length > 20,
            `${file} needs a reason, not "${reason}"`,
        );
    }
});

test('the allowlist stays small enough to read', () => {
    assert.ok(
        ALLOWED.size <= 8,
        `${ALLOWED.size} exceptions is a rule nobody follows any more`,
    );
});

if (failures) {
    console.error(`\n${failures} test(ów) nie przeszło`);
    process.exit(1);
}
console.log('\nWszystkie testy przeszły');
