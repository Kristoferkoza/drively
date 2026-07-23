import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { getDefaultBookableSlotDuration } from '@/app/(dashboard)/szkoly/[slug]/_calendar/components/bookable-slot-duration';

describe('bookable slot duration helpers', () => {
    it('uses the clicked calendar range when it matches a supported duration', () => {
        assert.equal(getDefaultBookableSlotDuration('13:00', '14:30'), '90');
        assert.equal(getDefaultBookableSlotDuration('08:00', '09:00'), '60');
        assert.equal(getDefaultBookableSlotDuration('10:00', '12:00'), '120');
    });

    it('falls back to the standard 90-minute lesson length for custom ranges', () => {
        assert.equal(getDefaultBookableSlotDuration('13:00', '13:30'), '90');
        assert.equal(getDefaultBookableSlotDuration('13:00', '13:45'), '90');
        assert.equal(getDefaultBookableSlotDuration('bad', '13:45'), '90');
    });
});
