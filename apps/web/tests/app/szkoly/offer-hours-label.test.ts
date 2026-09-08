import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { formatOfferHoursLabel } from '@/app/(dashboard)/szkoly/[slug]/finanse/cennik/lib/offer-hours-label';

describe('formatOfferHoursLabel', () => {
    // The pricing column is narrower than this label, so the label wraps in
    // both the table and the card. With ordinary spaces it wrapped between a
    // count and its unit, leaving "20" on one line and "godz." on the next.
    // The assertion pins the no-break spaces, because the obvious cleanup here
    // is to reach for a shared hours formatter that spells them as plain ones.
    it('binds every count to its unit with a no-break space', () => {
        assert.equal(
            formatOfferHoursLabel({ theoryHours: 30, practiceHours: 20 }),
            '30\u00A0godz. teorii · 20\u00A0godz. praktyki',
        );
    });
});
