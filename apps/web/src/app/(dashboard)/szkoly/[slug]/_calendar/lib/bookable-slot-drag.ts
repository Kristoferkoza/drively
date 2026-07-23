import type { ScheduleCalendarEvent } from '@/components/schedule-calendar';

/**
 * True when the staff viewer may drag/resize this bookable lesson slot on the
 * calendar. Mirrors the hide button: available when the viewer can manage
 * bookable slots and the slot is active. The backend is the authority on
 * ownership (own slot or canManageAvailability) and on past/overlap rejection.
 */
export const isBookableSlotEditable = (
    event: ScheduleCalendarEvent,
    ctx: { canManageBookableSlots: boolean },
): boolean =>
    ctx.canManageBookableSlots &&
    event.type === 'bookable_slot' &&
    event.status === 'active';
