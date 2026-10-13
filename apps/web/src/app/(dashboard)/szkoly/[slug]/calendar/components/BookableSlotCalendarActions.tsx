import Link from 'next/link';

import type {
    ScheduleCalendarEmptySlot,
    ScheduleCalendarRenderOptions,
} from '@/components/schedule-calendar';
import { Button } from '@/components/ui/button';

import type { LessonSchedulingOptions } from '@/lib/lesson/schemas';

import { CompleteLessonButton } from '../../lekcje/nadchodzace/components/CompleteLessonButton';
import type {
    SchoolCalendarEvent,
    SchoolCalendarInstructor,
} from '../../lib/schemas/calendar';
import { BookableSlotEmptyCellAction } from './BookableSlotEmptyCellAction';
import { HideBookableSlotButton } from './HideBookableSlotButton';
import {
    canAddCalendarEntry,
    getSchoolWorkingHoursHref,
} from './calendar-instructor-context';

interface BookableSlotCalendarActionsProps {
    schoolSlug: string;
    event: SchoolCalendarEvent;
    canManageBookableSlots: boolean;
    canManageSchoolAvailability: boolean;
}

/** A render extension, so the reusable calendar card stays independent of lesson-slot mutations. */
const BookableSlotCalendarActions = ({
    schoolSlug,
    event,
    canManageBookableSlots,
    canManageSchoolAvailability,
}: BookableSlotCalendarActionsProps) => {
    // A lesson past its time waits for its entry; whoever may close it does so here.
    if (event.type === 'lesson' && event.canComplete) {
        return (
            <CompleteLessonButton
                schoolSlug={schoolSlug}
                lesson={{
                    uuid: event.uuid,
                    studentName: event.studentName ?? event.title,
                    date: event.date,
                    startTime: event.startTime,
                    endTime: event.endTime,
                }}
            />
        );
    }

    const workingHoursHref = getSchoolWorkingHoursHref(event, {
        schoolSlug,
        canManageSchoolAvailability,
    });
    if (workingHoursHref) {
        return (
            <Button asChild variant="outline" size="sm">
                <Link href={workingHoursHref}>Otwórz godziny pracy szkoły</Link>
            </Button>
        );
    }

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
    canManageSchoolAvailability: boolean;
    selectedInstructorUuid?: string;
    instructors: SchoolCalendarInstructor[];
    calendarEvents?: readonly SchoolCalendarEvent[];
    lessonSchedulingOptions?: LessonSchedulingOptions | null;
}

/** In the school folder so the global component never imports school server actions. */
export const createBookableSlotCalendarRenderers = ({
    schoolSlug,
    canManageBookableSlots,
    canManageSchoolAvailability,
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
            canManageSchoolAvailability={canManageSchoolAvailability}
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

    // The views arm Alt+N and its hint whenever a renderer is passed, so none is
    // passed when no cell would have anything to add.
    return {
        renderEventActions,
        renderEmptySlotAction: canAddCalendarEntry({
            canManageBookableSlots,
            lessonSchedulingOptions,
            selectedInstructorUuid,
        })
            ? renderEmptySlotAction
            : undefined,
    };
};
