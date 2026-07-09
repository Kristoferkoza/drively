import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    getInitialStandaloneServiceQuantities,
    getNormalizedStandaloneServiceQuantity,
    getStandaloneServiceSummary,
} from '@/app/(dashboard)/wyszukiwarka/szkoly/[uuid]/components/standalone-services/selection';
import type { PublicSchoolService } from '@/app/(dashboard)/wyszukiwarka/szkoly/[uuid]/lib/schemas';

const createService = (
    overrides: Partial<PublicSchoolService> = {},
): PublicSchoolService => ({
    uuid: '11111111-1111-4111-8111-111111111111',
    name: 'Jazda doszkalająca B',
    description: '',
    serviceType: 'DRIVING_HOURS',
    fulfillmentType: 'DRIVING_HOUR_BALANCE',
    categories: ['B'],
    price: 20_000,
    unitLabel: 'godz.',
    minQuantity: 1,
    maxQuantity: 10,
    discountRules: [{ minQuantity: 10, unitPrice: 18_000 }],
    studentPrice: null,
    studentDiscountRules: [],
    usesStudentPricing: false,
    availableAsCourseAddon: false,
    availableStandalone: true,
    ...overrides,
});

describe('getInitialStandaloneServiceQuantities', () => {
    it('uses each service minimum quantity as initial value', () => {
        const services = [
            createService({
                uuid: '11111111-1111-4111-8111-111111111111',
                minQuantity: 1,
            }),
            createService({
                uuid: '22222222-2222-4222-8222-222222222222',
                minQuantity: 2,
            }),
        ];

        assert.deepEqual(getInitialStandaloneServiceQuantities(services), {
            '11111111-1111-4111-8111-111111111111': 1,
            '22222222-2222-4222-8222-222222222222': 2,
        });
    });
});

describe('getNormalizedStandaloneServiceQuantity', () => {
    it('clamps quantity to service limits', () => {
        const service = createService({ minQuantity: 2, maxQuantity: 8 });

        assert.equal(getNormalizedStandaloneServiceQuantity(1, service), 2);
        assert.equal(getNormalizedStandaloneServiceQuantity(9, service), 8);
        assert.equal(getNormalizedStandaloneServiceQuantity(5, service), 5);
    });

    it('uses minimum quantity for invalid numeric input', () => {
        assert.equal(
            getNormalizedStandaloneServiceQuantity(
                Number.NaN,
                createService({ minQuantity: 2 }),
            ),
            2,
        );
    });
});

describe('getStandaloneServiceSummary', () => {
    it('calculates totals with quantity discounts', () => {
        assert.deepEqual(getStandaloneServiceSummary(createService(), 10), {
            service: createService(),
            quantity: 10,
            unitPrice: 18_000,
            regularUnitPrice: 18_000,
            totalPrice: 180_000,
            hasStudentPrice: false,
            hasQuantityDiscount: true,
        });
    });

    it('uses student pricing when returned by the backend', () => {
        const service = createService({
            studentPrice: 17_000,
            studentDiscountRules: [{ minQuantity: 10, unitPrice: 16_000 }],
            usesStudentPricing: true,
        });

        assert.deepEqual(getStandaloneServiceSummary(service, 10), {
            service,
            quantity: 10,
            unitPrice: 16_000,
            regularUnitPrice: 18_000,
            totalPrice: 160_000,
            hasStudentPrice: true,
            hasQuantityDiscount: true,
        });
    });
});
