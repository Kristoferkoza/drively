/* eslint-disable security/detect-object-injection -- the test only reads and writes process.env under the local constant keys. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { afterEach, describe, it } from 'node:test';

import { isModuleEnabled, type ModuleId } from '@/lib/feature-flags/resolve';

const VARIABLES: Record<ModuleId, string> = {
    driverZone: 'NEXT_PUBLIC_FEATURE_DRIVER_ZONE',
    marketplace: 'NEXT_PUBLIC_FEATURE_MARKETPLACE',
    premium: 'NEXT_PUBLIC_FEATURE_PREMIUM',
};
const ORIGINAL = Object.fromEntries(
    Object.values(VARIABLES).map((name) => [name, process.env[name]]),
);

afterEach(() => {
    for (const [name, value] of Object.entries(ORIGINAL)) {
        if (value === undefined) delete process.env[name];
        else process.env[name] = value;
    }
});

describe('isModuleEnabled', () => {
    for (const [moduleId, envVar] of Object.entries(VARIABLES) as [
        ModuleId,
        string,
    ][]) {
        // Two modules are off by a product decision and the third by deferral;
        // none may go live because a deployment forgot a variable.
        it(`keeps ${moduleId} off while ${envVar} is unset`, () => {
            delete process.env[envVar];
            assert.equal(isModuleEnabled(moduleId), false);
        });

        it(`turns ${moduleId} on only for an explicit enabling value`, () => {
            for (const value of ['true', '1', 'on', ' ON ']) {
                process.env[envVar] = value;
                assert.equal(isModuleEnabled(moduleId), true, value);
            }
            for (const value of ['false', '0', 'off', 'yes', '']) {
                process.env[envVar] = value;
                assert.equal(isModuleEnabled(moduleId), false, value);
            }
        });
    }

    it('reads each module from its own variable', () => {
        process.env[VARIABLES.marketplace] = 'true';
        delete process.env[VARIABLES.driverZone];
        delete process.env[VARIABLES.premium];

        assert.equal(isModuleEnabled('marketplace'), true);
        assert.equal(isModuleEnabled('driverZone'), false);
        assert.equal(isModuleEnabled('premium'), false);
    });
});

// Node reads `process.env` live, so behaviour tests pass even when the browser bundle
// keeps a variable name instead of its value. Only a literal `process.env.NAME` read is
// inlined by Next, so this asserts on the source.
describe('isModuleEnabled reads its variables in a form the bundler can inline', () => {
    const source = readFileSync('src/lib/feature-flags/resolve.ts', 'utf8');

    it('spells out every module variable in full', () => {
        for (const envVar of Object.values(VARIABLES)) {
            assert.ok(
                source.includes(`process.env.${envVar}`),
                `process.env.${envVar} must be read literally, or Next cannot inline it`,
            );
        }
    });

    it('never reads the environment through a computed key', () => {
        assert.ok(
            !/process\.env\s*\[/.test(source),
            'process.env[...] survives bundling as a lookup against an empty shim',
        );
    });
});
/* eslint-enable security/detect-object-injection */
