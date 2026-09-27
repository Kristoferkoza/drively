import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    emptyCourseCheckoutDraft,
    parseCourseCheckoutDraft,
} from '@/app/(dashboard)/wyszukiwarka/kursy/[uuid]/lib/course-checkout-draft';

describe('course checkout draft', () => {
    it('parses a valid session storage draft', () => {
        assert.deepEqual(
            parseCourseCheckoutDraft(
                JSON.stringify({
                    selectedVariantUuid: '22222222-2222-2222-2222-222222222222',
                    selectedTheoryMode: 'ON_SITE',
                    selectedServiceAddons: [
                        {
                            uuid: '44444444-4444-4444-4444-444444444444',
                            quantity: 10,
                        },
                    ],
                }),
            ),
            {
                selectedVariantUuid: '22222222-2222-2222-2222-222222222222',
                selectedTheoryMode: 'ON_SITE',
                selectedServiceAddons: [
                    {
                        uuid: '44444444-4444-4444-4444-444444444444',
                        quantity: 10,
                    },
                ],
            },
        );
    });

    it('ignores invalid stored draft data', () => {
        assert.deepEqual(
            parseCourseCheckoutDraft(
                JSON.stringify({
                    selectedVariantUuid: '',
                    selectedServiceAddons: 'wrong',
                    selectedTheoryMode: 'invalid',
                }),
            ),
            emptyCourseCheckoutDraft,
        );
    });

    it('keeps the valid add-ons of a stored selection and drops the rest', () => {
        const uuid = '44444444-4444-4444-4444-444444444444';

        assert.deepEqual(
            parseCourseCheckoutDraft(
                JSON.stringify({
                    selectedServiceAddons: [
                        { uuid, quantity: 3 },
                        { uuid: 123, quantity: 1 },
                        { uuid: ' ', quantity: 1 },
                        { uuid, quantity: 'wrong' },
                    ],
                }),
            ).selectedServiceAddons,
            [{ uuid, quantity: 3 }],
        );
    });
});
