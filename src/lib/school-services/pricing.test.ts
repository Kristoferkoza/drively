import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { getSchoolServiceUnitPriceForQuantity } from './pricing';

describe('getSchoolServiceUnitPriceForQuantity', () => {
    it('returns the base price when no discount threshold matches', () => {
        assert.equal(
            getSchoolServiceUnitPriceForQuantity({
                basePrice: 18_000,
                discountRules: [{ minQuantity: 10, unitPrice: 17_000 }],
                quantity: 5,
            }),
            18_000,
        );
    });

    it('returns the best matching quantity discount regardless of rule order', () => {
        assert.equal(
            getSchoolServiceUnitPriceForQuantity({
                basePrice: 18_000,
                discountRules: [
                    { minQuantity: 5, unitPrice: 17_500 },
                    { minQuantity: 10, unitPrice: 17_000 },
                ],
                quantity: 12,
            }),
            17_000,
        );
    });
});
