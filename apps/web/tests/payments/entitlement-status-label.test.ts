import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { getPaymentEntitlementStatusLabel } from '@/lib/payments/labels';

// A school, promotion or manual grant keeps the status ACTIVE after its end date,
// so the profile names what the backend says theory honours.
describe('payment entitlement status label', () => {
    it('names a grant theory still honours as active', () => {
        assert.equal(
            getPaymentEntitlementStatusLabel({
                status: 'ACTIVE',
                isActive: true,
            }),
            'Aktywny',
        );
    });

    it('names a grant past its end as expired though its status says active', () => {
        assert.equal(
            getPaymentEntitlementStatusLabel({
                status: 'ACTIVE',
                isActive: false,
            }),
            'Wygasły',
        );
    });

    it('keeps the status word for a revoked grant', () => {
        assert.equal(
            getPaymentEntitlementStatusLabel({
                status: 'REVOKED',
                isActive: false,
            }),
            'Cofnięty',
        );
    });
});
