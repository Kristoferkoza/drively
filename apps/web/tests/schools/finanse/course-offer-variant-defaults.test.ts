import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { getCourseOfferVariantFormValues } from '@/app/(dashboard)/szkoly/[slug]/finanse/cennik/components/course-offer-defaults';
import type { CourseOffer } from '@/app/(dashboard)/szkoly/[slug]/finanse/cennik/lib/schemas';

const OFFER_UUID = '11111111-1111-4111-a111-111111111111';
const VARIANT_UUID = '22222222-2222-4222-a222-222222222222';

const variant = {
    uuid: VARIANT_UUID,
    variantType: 'ACCELERATED',
    name: 'Przyspieszony',
    description: '',
    price: 3900,
    theoryHours: 30,
    practiceHours: 30,
    sortOrder: 1,
    isDefault: false,
    isActive: true,
    acceptsEnrollments: true,
};

const offer = (variants: (typeof variant)[]) =>
    ({ uuid: OFFER_UUID, variants }) as unknown as CourseOffer;

describe('one variant form of an offer', () => {
    it('edits a stored variant under its own uuid', () => {
        const values = getCourseOfferVariantFormValues(
            'osk',
            offer([variant]),
            variant as CourseOffer['variants'][number],
        );

        assert.equal(values.uuid, VARIANT_UUID);
        assert.equal(values.offerUuid, OFFER_UUID);
        assert.equal(values.price, 3900);
    });

    it('makes a new variant the default only when the offer has none yet', () => {
        const first = getCourseOfferVariantFormValues('osk', offer([]));
        const next = getCourseOfferVariantFormValues('osk', offer([variant]));

        assert.equal(first.uuid, undefined);
        assert.equal(first.isDefault, true);
        assert.equal(next.isDefault, false);
        assert.equal(next.sortOrder, 1);
        assert.equal(next.price, '');
    });
});
