import type {
    ScheduleCalendarEmptySlot,
    ScheduleCalendarEventMode,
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

interface CreateBookableSlotRenderersInput {
    schoolUuid: string;
    canManageBookableSlots: boolean;
    selectedInstructorUuid?: string;
    instructors: SchoolCalendarInstructor[];
    lessonSchedulingOptions?: LessonSchedulingOptions | null;
}

/**
 * Creates typed renderers for the shared schedule calendar.
 *
 * Keeping this small factory in the school feature folder prevents the global
 * component from importing application-specific server actions or instructor
 * selection rules.
 */
export const createBookableSlotCalendarRenderers = ({
    schoolUuid,
    canManageBookableSlots,
    selectedInstructorUuid,
    instructors,
    lessonSchedulingOptions,
}: CreateBookableSlotRenderersInput): Pick<
    ScheduleCalendarRenderOptions<SchoolCalendarEvent>,
    'renderEventActions' | 'renderEmptySlotAction'
> => {
    const renderEventActions = (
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

    const renderEmptySlotAction = (slot: ScheduleCalendarEmptySlot) => {
        return (
            <BookableSlotEmptyCellAction
                schoolUuid={schoolUuid}
                slot={slot}
                selectedInstructorUuid={selectedInstructorUuid}
                instructors={instructors}
                canManageBookableSlots={canManageBookableSlots}
                lessonSchedulingOptions={lessonSchedulingOptions}
            />
        );
    };

    return { renderEventActions, renderEmptySlotAction };
};

/** Backward-compatible alias for older call sites kept during calendar rollout. */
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
