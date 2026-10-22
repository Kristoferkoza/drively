'use client';

import { useCallback, useMemo, useState } from 'react';

import {
    SCHEDULE_CALENDAR_HIDDEN_LEGEND_TYPES_PARAM_NAME,
    ScheduleCalendar,
    isScheduleCalendarEventEditable,
    type ScheduleCalendarEventDraft,
    type ScheduleCalendarLegendItem,
} from '@/components/schedule-calendar';

import type { AvailabilityDateException } from '@/lib/availability';
import type { LessonSchedulingOptions } from '@/lib/lesson/schemas';
import type { WeeklyAvailability } from '@/lib/time';

import type {
    SchoolCalendarEvent,
    SchoolCalendarInstructor,
} from '../../lib/schemas/calendar';
import { isBookableSlotEditable } from '../lib/bookable-slot-drag';
import {
    getDragFamily,
    isOwnDateExceptionEditable,
    isOwnWeeklyScheduleEditable,
    toInstructorCalendarEvents,
    type ScheduleDragFamily,
} from '../lib/schedule-drag';
import { createBookableSlotCalendarRenderers } from './BookableSlotCalendarActions';
import { BookableSlotDragConfirmDialog } from './BookableSlotDragConfirmDialog';
import { DateExceptionDragConfirmDialog } from './DateExceptionDragConfirmDialog';
import { LessonDragConfirmDialog } from './LessonDragConfirmDialog';
import { ScheduleDragConfirmDialog } from './ScheduleDragConfirmDialog';

interface InstructorScheduleCalendarProps {
    schoolSlug: string;
    selectedDay: Date;
    weekDays: readonly Date[];
    selectedDate: string;
    events: readonly SchoolCalendarEvent[];
    legend: readonly ScheduleCalendarLegendItem[];
    canManageBookableSlots: boolean;
    canManageSchoolAvailability: boolean;
    selectedInstructorUuid?: string;
    instructors: SchoolCalendarInstructor[];
    lessonSchedulingOptions: LessonSchedulingOptions | null;
    emptyTitle?: string;
    emptyDescription?: string;
    selfScoped: boolean;
    weeklyAvailability: WeeklyAvailability | null;
    dateExceptions: AvailabilityDateException[];
}

// `ScheduleCalendar` is a client component, so its render hooks cannot come from
// the server page. This wrapper builds them inside the client boundary while the
// page keeps fetching on the server.
export const InstructorScheduleCalendar = ({
    schoolSlug,
    selectedDay,
    weekDays,
    selectedDate,
    events,
    legend,
    canManageBookableSlots,
    canManageSchoolAvailability,
    selectedInstructorUuid,
    instructors,
    lessonSchedulingOptions,
    emptyTitle,
    emptyDescription,
    selfScoped,
    weeklyAvailability,
    dateExceptions,
}: InstructorScheduleCalendarProps) => {
    const [draft, setDraft] =
        useState<ScheduleCalendarEventDraft<SchoolCalendarEvent> | null>(null);

    const isEventEditable = useCallback(
        (event: SchoolCalendarEvent) =>
            isScheduleCalendarEventEditable(event) ||
            isOwnWeeklyScheduleEditable(event, {
                selfScoped,
                weeklyAvailability,
            }) ||
            isOwnDateExceptionEditable(event, { selfScoped, dateExceptions }) ||
            isBookableSlotEditable(event, { canManageBookableSlots }),
        [
            selfScoped,
            weeklyAvailability,
            dateExceptions,
            canManageBookableSlots,
        ],
    );

    const mappedEvents = useMemo(
        () =>
            toInstructorCalendarEvents(events, {
                selfScoped,
                weeklyAvailability,
                dateExceptions,
            }),
        [events, selfScoped, weeklyAvailability, dateExceptions],
    );

    const { renderEventActions, renderEmptySlotAction } =
        createBookableSlotCalendarRenderers({
            schoolSlug,
            canManageBookableSlots,
            canManageSchoolAvailability,
            selectedInstructorUuid,
            instructors,
            calendarEvents: mappedEvents,
            lessonSchedulingOptions,
        });

    const dragFamily = draft ? getDragFamily(draft.event) : null;
    const draftFor = (family: ScheduleDragFamily) =>
        dragFamily === family ? draft : null;

    return (
        <>
            <ScheduleCalendar
                selectedDay={selectedDay}
                weekDays={weekDays}
                selectedDate={selectedDate}
                events={mappedEvents}
                legend={legend}
                legendFilterParamName={
                    SCHEDULE_CALENDAR_HIDDEN_LEGEND_TYPES_PARAM_NAME
                }
                emptyTitle={emptyTitle}
                emptyDescription={emptyDescription}
                renderEventActions={renderEventActions}
                renderEmptySlotAction={renderEmptySlotAction}
                isEventEditable={isEventEditable}
                onEventDraftChange={setDraft}
            />
            <LessonDragConfirmDialog
                schoolSlug={schoolSlug}
                draft={draftFor('lesson')}
                onClose={() => setDraft(null)}
            />
            <ScheduleDragConfirmDialog
                schoolSlug={schoolSlug}
                draft={draftFor('weeklySchedule')}
                weeklyAvailability={weeklyAvailability}
                dateExceptions={dateExceptions}
                onClose={() => setDraft(null)}
            />
            <DateExceptionDragConfirmDialog
                schoolSlug={schoolSlug}
                draft={draftFor('dateException')}
                dateExceptions={dateExceptions}
                onClose={() => setDraft(null)}
            />
            <BookableSlotDragConfirmDialog
                schoolSlug={schoolSlug}
                draft={draftFor('bookableSlot')}
                onClose={() => setDraft(null)}
            />
        </>
    );
};
