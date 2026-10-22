import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { isBookableSlotEditable } from '@/app/(dashboard)/szkoly/[slug]/calendar/lib/bookable-slot-drag';
import type { SchoolCalendarEvent } from '@/app/(dashboard)/szkoly/[slug]/lib/schemas/calendar';

type SlotEvent = Pick<SchoolCalendarEvent, 'type' | 'status'>;

const bookableSlotEvent = (overrides: Partial<SlotEvent> = {}): SlotEvent => ({
    type: 'bookable_slot',
    status: 'active',
    ...overrides,
});

describe('isBookableSlotEditable', () => {
    it('is true for an active bookable slot when the viewer can manage slots', () => {
        assert.equal(
            isBookableSlotEditable(bookableSlotEvent(), {
                canManageBookableSlots: true,
            }),
            true,
        );
    });

    it('is false when the viewer cannot manage bookable slots', () => {
        assert.equal(
            isBookableSlotEditable(bookableSlotEvent(), {
                canManageBookableSlots: false,
            }),
            false,
        );
    });

    it('is false for a hidden slot (status !== active)', () => {
        assert.equal(
            isBookableSlotEditable(bookableSlotEvent({ status: 'hidden' }), {
                canManageBookableSlots: true,
            }),
            false,
        );
    });

    it('is false for a non-bookable-slot event', () => {
        assert.equal(
            isBookableSlotEditable(bookableSlotEvent({ type: 'lesson' }), {
                canManageBookableSlots: true,
            }),
            false,
        );
    });
});
