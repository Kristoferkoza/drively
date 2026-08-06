#!/usr/bin/env node
import assert from 'node:assert/strict';
import test from 'node:test';

const { resolveRoutes, unresolved } = await import('./faza7-sweep.mjs');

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
