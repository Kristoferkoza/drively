import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    getDefaultCourseServiceAddonSelection,
    getSelectedCourseServiceAddonDetails,
    normalizeCourseServiceAddonQuantity,
    parseStoredCourseServiceAddonSelection,
} from '@/app/(dashboard)/wyszukiwarka/kursy/[uuid]/lib/course-service-addon-selection';
import type { CourseServiceAddon } from '@/app/(dashboard)/wyszukiwarka/kursy/[uuid]/lib/schemas';

const addon: CourseServiceAddon = {
    uuid: '11111111-1111-1111-1111-111111111111',
    name: 'Jazda doszkalająca',
    description: '',
    serviceType: 'DRIVING_HOURS',
    fulfillmentType: 'DRIVING_HOUR_BALANCE',
    categories: ['B'],
    price: 18_000,
    unitLabel: 'godz.',
    minQuantity: 1,
    maxQuantity: 20,
    discountRules: [{ minQuantity: 10, unitPrice: 17_000 }],
    studentPrice: null,
    studentDiscountRules: [],
    usesStudentPricing: false,
    availableAsCourseAddon: true,
    availableStandalone: true,
};

describe('course service addon selection', () => {
    it('normalizes quantities to the service range', () => {
        assert.equal(normalizeCourseServiceAddonQuantity(addon, 0), 1);
        assert.equal(normalizeCourseServiceAddonQuantity(addon, 99), 20);
        assert.equal(normalizeCourseServiceAddonQuantity(addon, 5.8), 5);
    });

    it('calculates selected service addon details with quantity discounts', () => {
        assert.deepEqual(
            getSelectedCourseServiceAddonDetails(
                [addon],
                [{ uuid: addon.uuid, quantity: 10 }],
            ),
            [
                {
                    addon,
                    quantity: 10,
                    unitPrice: 17_000,
                    totalPrice: 170_000,
                },
            ],
        );
    });

    it('selects free course add-ons by default', () => {
        assert.deepEqual(
            getDefaultCourseServiceAddonSelection([
                addon,
                {
                    ...addon,
                    uuid: '22222222-2222-2222-2222-222222222222',
                    name: 'Badania lekarskie',
                    price: 0,
                    minQuantity: 1,
                    maxQuantity: 1,
                    discountRules: [],
                },
            ]),
            [
                {
                    uuid: '22222222-2222-2222-2222-222222222222',
                    quantity: 1,
                },
            ],
        );
    });

    it('ignores invalid stored selections', () => {
        assert.deepEqual(
            parseStoredCourseServiceAddonSelection(
                JSON.stringify([
                    { uuid: addon.uuid, quantity: 3 },
                    { uuid: 123, quantity: 1 },
                    { uuid: addon.uuid, quantity: 'wrong' },
                ]),
            ),
            [{ uuid: addon.uuid, quantity: 3 }],
        );
    });
});
