import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    getSchoolServiceCustomerPricing,
    getSchoolServiceUnitPriceForQuantity,
} from '@/lib/school-services/pricing';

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

describe('getSchoolServiceCustomerPricing', () => {
    it('uses standalone pricing when no student pricing is available', () => {
        assert.deepEqual(
            getSchoolServiceCustomerPricing({
                price: 20_000,
                discountRules: [{ minQuantity: 10, unitPrice: 19_000 }],
                studentPrice: null,
                studentDiscountRules: [],
                usesStudentPricing: false,
            }),
            {
                basePrice: 20_000,
                discountRules: [{ minQuantity: 10, unitPrice: 19_000 }],
                usesStudentPricing: false,
            },
        );
    });

    it('uses student pricing returned by the backend', () => {
        assert.deepEqual(
            getSchoolServiceCustomerPricing({
                price: 20_000,
                discountRules: [{ minQuantity: 10, unitPrice: 19_000 }],
                studentPrice: 17_000,
                studentDiscountRules: [{ minQuantity: 10, unitPrice: 16_000 }],
                usesStudentPricing: true,
            }),
            {
                basePrice: 17_000,
                discountRules: [{ minQuantity: 10, unitPrice: 16_000 }],
                usesStudentPricing: true,
            },
        );
    });
});
