import type {
    ScheduleCalendarEmptySlot,
    ScheduleCalendarRenderOptions,
} from '@/components/schedule-calendar';

import type { LessonSchedulingOptions } from '@/lib/lesson/schemas';

import type {
    SchoolCalendarEvent,
    SchoolCalendarInstructor,
} from '../../lib/calendar-schemas';
import { BookableSlotEmptyCellAction } from './BookableSlotEmptyCellAction';
import { HideBookableSlotButton } from './HideBookableSlotButton';

interface BookableSlotCalendarActionsProps {
    schoolSlug: string;
    event: SchoolCalendarEvent;
    canManageBookableSlots: boolean;
}

/** A render extension, so the reusable calendar card stays independent of lesson-slot mutations. */
const BookableSlotCalendarActions = ({
    schoolSlug,
    event,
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
            schoolSlug={schoolSlug}
            slotUuid={event.uuid}
            compact
        />
    );
};

interface CreateBookableSlotRenderersInput {
    schoolSlug: string;
    canManageBookableSlots: boolean;
    selectedInstructorUuid?: string;
    instructors: SchoolCalendarInstructor[];
    calendarEvents?: readonly SchoolCalendarEvent[];
    lessonSchedulingOptions?: LessonSchedulingOptions | null;
}

/** In the school folder so the global component never imports school server actions. */
export const createBookableSlotCalendarRenderers = ({
    schoolSlug,
    canManageBookableSlots,
    selectedInstructorUuid,
    instructors,
    calendarEvents,
    lessonSchedulingOptions,
}: CreateBookableSlotRenderersInput): Pick<
    ScheduleCalendarRenderOptions<SchoolCalendarEvent>,
    'renderEventActions' | 'renderEmptySlotAction'
> => {
    const renderEventActions = (event: SchoolCalendarEvent) => (
        <BookableSlotCalendarActions
            schoolSlug={schoolSlug}
            event={event}
            canManageBookableSlots={canManageBookableSlots}
        />
    );

    const renderEmptySlotAction = (slot: ScheduleCalendarEmptySlot) => {
        return (
            <BookableSlotEmptyCellAction
                schoolSlug={schoolSlug}
                slot={slot}
                selectedInstructorUuid={selectedInstructorUuid}
                instructors={instructors}
                calendarEvents={calendarEvents}
                calendarInstructorUuid={selectedInstructorUuid}
                canManageBookableSlots={canManageBookableSlots}
                lessonSchedulingOptions={lessonSchedulingOptions}
            />
        );
    };

    return { renderEventActions, renderEmptySlotAction };
};
