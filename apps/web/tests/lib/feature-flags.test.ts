/* eslint-disable security/detect-object-injection -- the test only reads and writes process.env under the local constant keys ENV_VAR / PREMIUM_ENV_VAR. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { afterEach, describe, it } from 'node:test';

import { isModuleEnabled } from '@/lib/feature-flags';

const ENV_VAR = 'NEXT_PUBLIC_FEATURE_DRIVER_ZONE';
const ORIGINAL_VALUE = process.env[ENV_VAR];

afterEach(() => {
    if (ORIGINAL_VALUE === undefined) {
        delete process.env[ENV_VAR];
    } else {
        process.env[ENV_VAR] = ORIGINAL_VALUE;
    }
});

describe('isModuleEnabled', () => {
    it('enables the module by default when the environment variable is not set', () => {
        delete process.env[ENV_VAR];
        assert.equal(isModuleEnabled('driverZone'), true);
    });

    it('disables the module when the variable is explicitly turned off', () => {
        process.env[ENV_VAR] = 'false';
        assert.equal(isModuleEnabled('driverZone'), false);

        process.env[ENV_VAR] = '0';
        assert.equal(isModuleEnabled('driverZone'), false);

        process.env[ENV_VAR] = 'off';
        assert.equal(isModuleEnabled('driverZone'), false);
    });

    it('enables the module when the variable is explicitly set to an enabling value', () => {
        process.env[ENV_VAR] = 'true';
        assert.equal(isModuleEnabled('driverZone'), true);

        process.env[ENV_VAR] = '1';
        assert.equal(isModuleEnabled('driverZone'), true);
    });
});

describe('isModuleEnabled (premium module)', () => {
    const PREMIUM_ENV_VAR = 'NEXT_PUBLIC_FEATURE_PREMIUM';
    const PREMIUM_ORIGINAL = process.env[PREMIUM_ENV_VAR];

    afterEach(() => {
        if (PREMIUM_ORIGINAL === undefined) {
            delete process.env[PREMIUM_ENV_VAR];
        } else {
            process.env[PREMIUM_ENV_VAR] = PREMIUM_ORIGINAL;
        }
    });

    it('defaults to disabled and enables on a truthy value (QA-DOCS-003)', () => {
        delete process.env[PREMIUM_ENV_VAR];
        assert.equal(isModuleEnabled('premium'), false);

        process.env[PREMIUM_ENV_VAR] = 'true';
        assert.equal(isModuleEnabled('premium'), true);

        process.env[PREMIUM_ENV_VAR] = '1';
        assert.equal(isModuleEnabled('premium'), true);
    });

    it('stays disabled on an unrecognized value', () => {
        process.env[PREMIUM_ENV_VAR] = 'yes';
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
        for (const envVar of [
            'process.env.NEXT_PUBLIC_FEATURE_DRIVER_ZONE',
            'process.env.NEXT_PUBLIC_FEATURE_PREMIUM',
        ]) {
            assert.ok(
                source.includes(envVar),
                `${envVar} must be read literally, or Next cannot inline it`,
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
