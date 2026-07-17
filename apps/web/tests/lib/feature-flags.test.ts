/* eslint-disable security/detect-object-injection -- the test only reads and writes process.env under the single constant key ENV_VAR. */
import assert from 'node:assert/strict';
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
/* eslint-enable security/detect-object-injection */
