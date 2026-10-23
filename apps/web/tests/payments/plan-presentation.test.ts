import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    getDefaultPriceCode,
    getPlanPresentation,
} from '@/components/payments/subscription-plans/plan-helpers';

import type { PaymentPrice } from '@/lib/payments/schemas';

const price = (code: string): PaymentPrice => ({
    uuid: '11111111-1111-4111-8111-111111111111',
    code,
    label: code,
    amount: 49,
    currency: 'PLN',
    billingPeriod: 'MONTHLY',
    durationDays: 30,
    platformCommissionRate: 0,
});

describe('pricing plan presentation', () => {
    it('opens the theory page on the monthly plan', () => {
        assert.equal(
            getDefaultPriceCode(
                ['theory-14-days', 'theory-monthly', 'theory-yearly'].map(
                    price,
                ),
            ),
            'theory-monthly',
        );
    });

    it('falls back to the next ranked plan, then to the first one offered', () => {
        assert.equal(
            getDefaultPriceCode(
                ['theory-14-days', 'theory-yearly', 'theory-quarterly'].map(
                    price,
                ),
            ),
            'theory-quarterly',
        );
        assert.equal(
            getDefaultPriceCode(['theory-14-days', 'unknown-plan'].map(price)),
            'theory-14-days',
        );
        assert.equal(getDefaultPriceCode([]), '');
    });

    it('recognises a plan by its whole code, not a fragment of it', () => {
        assert.equal(
            getPlanPresentation(price('premium-monthly'))?.badge,
            'Najpopularniejszy',
        );
        assert.equal(getPlanPresentation(price('school-monthly')), null);
    });
});
