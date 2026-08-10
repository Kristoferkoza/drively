#!/usr/bin/env node
import assert from 'node:assert/strict';
import test from 'node:test';

const { classifyRoutes, listRouteFor, harvestIds, shapeOf } = await import('./faza7-api-probe.mjs');

test('classifyRoutes keeps authentication side effects out of the probe', () => {
    const { plain } = classifyRoutes([
        'api/v1/auth/token/',
        'api/v1/auth/password/reset/request/',
        'api/v1/auth/register/',
        'api/v1/auth/me/',
        'api/docs/',
    ]);
    // Probing the reset endpoint would mail every demo account and probing the
    // token endpoint would eat the login throttle the audit runs on.
    assert.deepEqual(plain, ['api/v1/auth/me/']);
});

test('classifyRoutes splits on whether an identifier is needed', () => {
    const { plain, parameterised } = classifyRoutes([
        'api/v1/schools/students/',
        'api/v1/schools/students/<uuid:uuid>/',
        '',
        '  api/v1/schools/lessons/  ',
    ]);
    assert.deepEqual(plain, ['api/v1/schools/students/', 'api/v1/schools/lessons/']);
    assert.deepEqual(parameterised, ['api/v1/schools/students/<uuid:uuid>/']);
});

test('listRouteFor walks back to the collection an identifier hangs off', () => {
    assert.equal(listRouteFor('api/v1/schools/students/<uuid:uuid>/'), 'api/v1/schools/students/');
    assert.equal(listRouteFor('api/v1/x/<uuid:a>/documents/<uuid:b>/'), 'api/v1/x/');
    assert.equal(listRouteFor('api/v1/schools/students/'), null);
});

test('harvestIds reads whichever key the serializer used', () => {
    assert.deepEqual(harvestIds({ results: [{ uuid: 'a' }, { id: 7 }, { slug: 'c' }] }), ['a', '7', 'c']);
    assert.deepEqual(harvestIds([{ uuid: 'a' }]), ['a']);
    assert.deepEqual(harvestIds({ results: [] }), []);
    assert.deepEqual(harvestIds({ detail: 'nope' }), []);
    assert.deepEqual(harvestIds({ results: [{ uuid: 'a' }, { uuid: 'b' }, { uuid: 'c' }, { uuid: 'd' }] }), ['a', 'b', 'c']);
});

test('shapeOf never lets the rate limiter pass as a denial', () => {
    // A throttled run that reads as "everyone is correctly refused" is the
    // worst outcome this probe can produce, so 429 gets its own shape.
    assert.equal(shapeOf(429, { detail: 'Request was throttled.' }), 'throttled');
});

test('shapeOf separates an empty answer from a refused one', () => {
    // The distinction the whole probe exists for: both of these are "no data on
    // screen", and only one of them is a permission boundary doing its job.
    assert.equal(shapeOf(200, { results: [] }), 'empty-list');
    assert.equal(shapeOf(403, { detail: 'brak uprawnienia' }), 'forbidden');
    assert.equal(shapeOf(404, {}), 'not-found');
    assert.equal(shapeOf(200, { results: [1, 2] }), 'list:2');
    assert.equal(shapeOf(200, { uuid: 'x' }), 'object');
    assert.equal(shapeOf(500, null), 'server-error');
    assert.equal(shapeOf(401, null), 'unauthenticated');
});
