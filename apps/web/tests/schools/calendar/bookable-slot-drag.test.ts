import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import type { ScheduleCalendarEvent } from '@/components/schedule-calendar';

import { isBookableSlotEditable } from '@/app/(dashboard)/szkoly/[slug]/calendar/lib/bookable-slot-drag';

const DAY = '2026-07-06';

const bookableSlotEvent = (
    overrides: Partial<ScheduleCalendarEvent> = {},
): ScheduleCalendarEvent => ({
    uuid: 'slot-1',
    type: 'bookable_slot',
    date: DAY,
    startsAt: new Date(`${DAY}T08:00:00`),
    startTime: '08:00',
    endTime: '09:00',
    title: 'Wolny termin do rezerwacji',
    tone: 'success',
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
