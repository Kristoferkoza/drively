/* eslint-disable security/detect-object-injection -- the test only reads and writes process.env under one local constant key. */
import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';

import { appendQueryString } from '@/lib/routes/path';
import { getPaymentPricingPath } from '@/lib/routes/payments';
import { getTheoryDashboardPath } from '@/lib/routes/theory';
import { getTheoryUnlockPath } from '@/lib/routes/theory-unlock';

const MARKETPLACE_VAR = 'NEXT_PUBLIC_FEATURE_MARKETPLACE';
const ORIGINAL_MARKETPLACE = process.env[MARKETPLACE_VAR];

afterEach(() => {
    if (ORIGINAL_MARKETPLACE === undefined) delete process.env[MARKETPLACE_VAR];
    else process.env[MARKETPLACE_VAR] = ORIGINAL_MARKETPLACE;
});

// What is worth asserting about a route is what the code decides, not what a
// template already says. Six cases here used to restate the literal each
// builder holds, so changing an address meant editing it twice and the test
// could never disagree with the source (L26-HYG-34). The formatter itself,
// including encoding and the throw on a missing param, is covered by
// `path.test.ts`; what is left are the two helpers that add something.
describe('route helpers that decide something', () => {
    it('appends a query string only when there is one', () => {
        assert.equal(
            appendQueryString('/wyszukiwarka/szkoly', 'category=B'),
            '/wyszukiwarka/szkoly?category=B',
        );
        assert.equal(
            appendQueryString('/wyszukiwarka/szkoly', ''),
            '/wyszukiwarka/szkoly',
        );
    });

    it('carries the license category into the theory dashboard', () => {
        assert.equal(getTheoryDashboardPath('B'), '/teoria?licenseCategory=B');
        assert.equal(
            getTheoryDashboardPath(),
            getTheoryDashboardPath(''),
            'no category and an empty category are the same address',
        );
        assert.ok(!getTheoryDashboardPath().includes('?'));
    });

    it('points the pricing link at the section a plan lives in', () => {
        assert.equal(
            getPaymentPricingPath('theory'),
            '/platnosci/cennik#teoria',
        );
        assert.equal(
            getPaymentPricingPath('premium'),
            '/platnosci/cennik#premium',
        );
        assert.ok(!getPaymentPricingPath().includes('#'));
    });

    it('sends the theory unlock to the price list only while the marketplace is on', () => {
        process.env[MARKETPLACE_VAR] = 'true';
        assert.equal(getTheoryUnlockPath(), '/platnosci/cennik#teoria');

        delete process.env[MARKETPLACE_VAR];
        assert.equal(getTheoryUnlockPath(), '/teoria');
    });
});
/* eslint-enable security/detect-object-injection */
