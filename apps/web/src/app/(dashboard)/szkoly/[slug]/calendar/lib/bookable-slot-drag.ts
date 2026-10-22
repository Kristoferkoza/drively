import type { SchoolCalendarEvent } from '../../lib/schemas/calendar';

/** The backend is the authority on ownership and on past or overlapping rejections. */
export const isBookableSlotEditable = (
    event: Pick<SchoolCalendarEvent, 'type' | 'status'>,
    ctx: { canManageBookableSlots: boolean },
): boolean =>
    ctx.canManageBookableSlots &&
    event.type === 'bookable_slot' &&
    event.status === 'active';
