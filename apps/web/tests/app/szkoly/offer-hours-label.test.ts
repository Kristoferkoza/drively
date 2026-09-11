import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { formatOfferHoursLabel } from '@/app/(dashboard)/szkoly/[slug]/finanse/cennik/lib/offer-hours-label';

describe('formatOfferHoursLabel', () => {
    // The column is about 98 px wide and the sentence this label used to spell
    // out needed 238 px, so it wrapped onto three lines. What the numbers count
    // moved to the column header, which the card at 360 px reuses as its field
    // label, and the label itself is down to two numbers and one unit.
    it('says the two counts and the unit once', () => {
        assert.equal(
            formatOfferHoursLabel({ theoryHours: 30, practiceHours: 20 }),
            '30 / 20 godz.',
        );
    });

    // The obvious cleanup here is a shared hours formatter that spells its
    // spaces as plain ones, and the break it would allow leaves a number
    // reading as a count of nothing.
    it('binds the second count to its unit with a no-break space', () => {
        const label = formatOfferHoursLabel({
            theoryHours: 30,
            practiceHours: 20,
        });

        assert.ok(
            label.includes('20 godz.'),
            `"${label}" may break between the count and its unit`,
        );
    });
});
