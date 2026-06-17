import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    emptyCourseCheckoutDraft,
    isEmptyCourseCheckoutDraft,
    parseCourseCheckoutDraft,
} from './course-checkout-draft';

describe('course checkout draft', () => {
    it('parses a valid session storage draft', () => {
        assert.deepEqual(
            parseCourseCheckoutDraft(
                JSON.stringify({
                    selectedInstructorUuid:
                        '11111111-1111-1111-1111-111111111111',
                    selectedVariantUuid:
                        '22222222-2222-2222-2222-222222222222',
                    selectedServiceAddons: [
                        {
                            uuid: '44444444-4444-4444-4444-444444444444',
                            quantity: 10,
                        },
                    ],
                }),
            ),
            {
                selectedInstructorUuid:
                    '11111111-1111-1111-1111-111111111111',
                selectedVariantUuid: '22222222-2222-2222-2222-222222222222',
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
                    selectedInstructorUuid: 123,
                    selectedVariantUuid: '',
                    selectedServiceAddons: 'wrong',
                }),
            ),
            emptyCourseCheckoutDraft,
        );
    });

    it('detects empty drafts', () => {
        assert.equal(isEmptyCourseCheckoutDraft(emptyCourseCheckoutDraft), true);
        assert.equal(
            isEmptyCourseCheckoutDraft({
                ...emptyCourseCheckoutDraft,
                selectedVariantUuid: '22222222-2222-2222-2222-222222222222',
            }),
            false,
        );
    });
});
