import type {
    ScheduleCalendarEventMode,
    ScheduleCalendarRenderOptions,
} from '@/components/schedule-calendar';

import type { SchoolCalendarEvent } from '../../lib/calendar-schemas';
import { HideBookableSlotButton } from './HideBookableSlotButton';

interface BookableSlotCalendarActionsProps {
    schoolUuid: string;
    event: SchoolCalendarEvent;
    mode: ScheduleCalendarEventMode;
    canManageBookableSlots: boolean;
}

/**
 * Renders instructor-calendar actions for bookable lesson slots.
 *
 * The global calendar accepts this as a render extension, which keeps reusable
 * calendar cards independent from Drively lesson-slot mutations.
 */
export const BookableSlotCalendarActions = ({
    schoolUuid,
    event,
    mode,
    canManageBookableSlots,
}: BookableSlotCalendarActionsProps) => {
    if (
        !canManageBookableSlots ||
        event.type !== 'bookable_slot' ||
        event.status !== 'active'
    ) {
        return null;
    }

    return (
        <HideBookableSlotButton
            schoolUuid={schoolUuid}
            slotUuid={event.uuid}
            compact={mode === 'absolute'}
        />
    );
};

/**
 * Creates a typed action renderer for the shared schedule calendar.
 *
 * Keeping this small factory in the school feature folder prevents the global
 * component from importing application-specific server actions.
 */
export const createBookableSlotActionRenderer = ({
    schoolUuid,
    canManageBookableSlots,
}: {
    schoolUuid: string;
    canManageBookableSlots: boolean;
}): NonNullable<
    ScheduleCalendarRenderOptions<SchoolCalendarEvent>['renderEventActions']
> => {
    const renderBookableSlotActions = (
        event: SchoolCalendarEvent,
        mode: ScheduleCalendarEventMode,
    ) => (
        <BookableSlotCalendarActions
            schoolUuid={schoolUuid}
            event={event}
            mode={mode}
            canManageBookableSlots={canManageBookableSlots}
        />
    );

    return renderBookableSlotActions;
};
