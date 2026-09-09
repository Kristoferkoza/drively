import type { ScheduleCalendarEvent } from '@/components/schedule-calendar';

/** The backend is the authority on ownership and on past or overlapping rejections. */
export const isBookableSlotEditable = (
    event: ScheduleCalendarEvent,
    ctx: { canManageBookableSlots: boolean },
): boolean =>
    ctx.canManageBookableSlots &&
    event.type === 'bookable_slot' &&
    event.status === 'active';
