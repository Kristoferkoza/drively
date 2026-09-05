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
        // Two of the modules are off by a product decision (SCOPE-01) and the
        // third by deferral (QA-DOCS-003); none may go live because a
        // deployment forgot a variable.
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

// Everything above passes whether or not the flags work in a browser, because
// Node reads `process.env` live and never inlines anything. The bug this guards
// against lived under exactly that blind spot: resolving the variable *name*
// from a registry and reading `process.env[name]` left the name in the client
// bundle as a string, so every module came back enabled however the deployment
// was configured, with the whole suite green.
//
// So this asserts on the source instead of on behavior. The literal read is the
// single property that makes Next substitute a value at build time, and it
// cannot be observed from inside the test process.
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
