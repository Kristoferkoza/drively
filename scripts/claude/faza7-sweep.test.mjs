#!/usr/bin/env node
import assert from 'node:assert/strict';
import test from 'node:test';

const { resolveRoutes, unresolved, LANGUAGE } = await import('./faza7-sweep.mjs');

test('resolveRoutes substitutes discovered values', () => {
    const routes = resolveRoutes('/szkoly/{slug},/szkoly/{slug}/kursanci/{studentId}', {
        slug: 'warszawa-autowera',
        studentId: 'abc-123',
    });
    assert.deepEqual(routes, [
        '/szkoly/warszawa-autowera',
        '/szkoly/warszawa-autowera/kursanci/abc-123',
    ]);
});

test('resolveRoutes trims and drops empty entries', () => {
    assert.deepEqual(resolveRoutes(' /a , , /b ', {}), ['/a', '/b']);
    assert.deepEqual(resolveRoutes('', {}), []);
    assert.deepEqual(resolveRoutes(undefined, {}), []);
});

test('an unknown placeholder is kept, not silently emptied', () => {
    // The sweep would otherwise request /szkoly/ and report findings for a 404.
    const routes = resolveRoutes('/szkoly/{slug}', {});
    assert.deepEqual(routes, ['/szkoly/{slug}']);
    assert.deepEqual(unresolved(routes), ['/szkoly/{slug}']);
});

test('unresolved reports nothing when every placeholder was filled', () => {
    assert.deepEqual(unresolved(resolveRoutes('/szkoly/{slug}', { slug: 'x' })), []);
});

/* --------------------------------------------------------------- language */

// A language rule fails silently in both directions: too loose and every route
// drowns in false alarms, too tight and it reports nothing while looking green.
// Each case below is paired: one string that must match, one that must not.

// Flags mirror the ones `measure` builds these with; a rule tested
// case-sensitively and run case-insensitively is not the rule under test.
const numeral = () => new RegExp(LANGUAGE.numeral, 'i');
const english = () => new RegExp(LANGUAGE.english, 'gi');
const diacritics = () => new RegExp(LANGUAGE.noDiacritics, 'i');
const jargonWord = () => new RegExp(LANGUAGE.jargonWord, 'i');
const httpCode = () => new RegExp(LANGUAGE.httpCode, 'i');

test('numeral rule catches a count glued to the wrong case', () => {
    assert.ok(numeral().test('1 nieprzeczytanych'), 'a genitive plural after 1 is always wrong');
    assert.ok(numeral().test('3 kursantów'), '2-4 take the nominative plural');
    assert.ok(numeral().test('Masz 1 nowych wiadomości'));
});

test('numeral rule leaves correct Polish alone', () => {
    assert.ok(!numeral().test('1 kursant'));
    assert.ok(!numeral().test('5 kursantów'), '5 and up do take the genitive');
    assert.ok(!numeral().test('12 kursantów'), 'the teens take the genitive too');
    assert.ok(!numeral().test('21 kursantów'));
    assert.ok(!numeral().test('3 lekcje'));
});

test('english rule needs two function words, not one loanword', () => {
    const hits = (text) => [...new Set((text.match(english()) ?? []).map((w) => w.toLowerCase()))].length;
    assert.ok(hits('Too small: expected string to have >=2 characters') >= 2);
    assert.ok(hits('This field is required') >= 2);
    assert.ok(hits('Pobierz PDF') < 2, 'a loanword is not English prose');
    assert.ok(hits('Zapisz zmiany') < 2);
    assert.ok(hits('Status: OK') < 2);
});

test('diacritics rule only lists spellings that are not Polish words', () => {
    assert.ok(diacritics().test('Zglos blad'));
    assert.ok(diacritics().test('Wiecej informacji'));
    assert.ok(!diacritics().test('Jazdy kursanta'), 'jazdy is spelled without diacritics');
    assert.ok(!diacritics().test('Zadania biura'), 'zadania is a real word as written');
    assert.ok(!diacritics().test('Kursanci i instruktorzy'));
});

test('jargon rule respects word boundaries', () => {
    assert.ok(jargonWord().test('Wartość null w polu'));
    assert.ok(jargonWord().test('Błąd API'));
    assert.ok(!jargonWord().test('Kurs annullowany'), 'null inside a word is not jargon');
    assert.ok(!jargonWord().test('Kapitał zakładowy'));
});

test('http code rule needs the code to be presented as a code', () => {
    assert.ok(httpCode().test('HTTP 403'));
    assert.ok(httpCode().test('kod: 500'));
    assert.ok(!httpCode().test('Do zapłaty 403 zł'), 'a price is not a status code');
});
