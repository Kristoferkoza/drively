'use client';

import { useCallback, useMemo, useState } from 'react';

import {
    SCHEDULE_CALENDAR_HIDDEN_LEGEND_TYPES_PARAM_NAME,
    ScheduleCalendar,
    isScheduleCalendarEventEditable,
    type ScheduleCalendarEvent,
    type ScheduleCalendarEventDraft,
    type ScheduleCalendarLegendItem,
} from '@/components/schedule-calendar';

import type { AvailabilityDateException } from '@/lib/availability';
import type { LessonSchedulingOptions } from '@/lib/lesson/schemas';
import type { WeeklyAvailability } from '@/lib/time';

import type {
    SchoolCalendarEvent,
    SchoolCalendarInstructor,
} from '../../lib/calendar-schemas';
import { isBookableSlotEditable } from '../lib/bookable-slot-drag';
import {
    isOwnDateExceptionEditable,
    isOwnWeeklyScheduleEditable,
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
    selectedInstructorUuid?: string;
    instructors: SchoolCalendarInstructor[];
    lessonSchedulingOptions: LessonSchedulingOptions | null;
    emptyTitle?: string;
    emptyDescription?: string;
    selfScoped: boolean;
    weeklyAvailability: WeeklyAvailability | null;
    dateExceptions: AvailabilityDateException[];
}

/**
 * Client wrapper that renders the instructor calendar on the shared component.
 *
 * `ScheduleCalendar` is a client component, so its `renderEventActions` and
 * `renderEmptySlotAction` hooks cannot be passed from the server page. This
 * wrapper builds those bookable-slot renderers inside the client boundary while
 * the page keeps fetching and filtering the calendar data on the server.
 */
export const InstructorScheduleCalendar = ({
    schoolSlug,
    selectedDay,
    weekDays,
    selectedDate,
    events,
    legend,
    canManageBookableSlots,
    selectedInstructorUuid,
    instructors,
    lessonSchedulingOptions,
    emptyTitle,
    emptyDescription,
    selfScoped,
    weeklyAvailability,
    dateExceptions,
}: InstructorScheduleCalendarProps) => {
    const [draft, setDraft] = useState<ScheduleCalendarEventDraft | null>(null);

    const isEventEditable = useCallback(
        (event: ScheduleCalendarEvent) =>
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

    // Promote own schedule and editable exceptions to the foreground when
    // self-scoped, so the instructor sees the block as interactive (not silent
    // background). isBlocking stays unchanged - empty slots inside availability
    // can still be booked. Every other resolved availability segment, blocking
    // or not, stays a quiet background wash (QA-001): the tone alone marks a
    // blocking one, drawing it as a competing foreground card is exactly the
    // "two peers" problem this component no longer has.
    const mappedEvents = useMemo(
        () =>
            events.map((event) =>
                isOwnWeeklyScheduleEditable(event, {
                    selfScoped,
                    weeklyAvailability,
                }) ||
                isOwnDateExceptionEditable(event, {
                    selfScoped,
                    dateExceptions,
                })
                    ? { ...event, visualRole: 'event' as const }
                    : event,
            ),
        [events, selfScoped, weeklyAvailability, dateExceptions],
    );

    const { renderEventActions, renderEmptySlotAction } =
        createBookableSlotCalendarRenderers({
            schoolSlug,
            canManageBookableSlots,
            selectedInstructorUuid,
            instructors,
            calendarEvents: mappedEvents,
            lessonSchedulingOptions,
        });

    // Split the draft by event family and source:
    // - bookable slot -> BookableSlotDragConfirmDialog
    // - lesson -> LessonDragConfirmDialog
    // - availability from the weekly schedule (source != availability_exception) -> ScheduleDragConfirmDialog (every week / this week)
    // - availability/unavailability from a day exception (source == availability_exception) -> DateExceptionDragConfirmDialog
    const draftEventSource = (draft?.event as { source?: string } | undefined)
        ?.source;
    const isAvailabilityDraft = draft?.event.type === 'availability_segment';
    const bookableSlotDraft =
        draft?.event.type === 'bookable_slot' ? draft : null;
    const exceptionDraft =
        isAvailabilityDraft && draftEventSource === 'availability_exception'
            ? draft
            : null;
    const scheduleDraft =
        isAvailabilityDraft && draftEventSource !== 'availability_exception'
            ? draft
            : null;
    const lessonDraft =
        draft && !isAvailabilityDraft && draft.event.type !== 'bookable_slot'
            ? draft
            : null;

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
                draft={lessonDraft}
                onClose={() => setDraft(null)}
            />
            <ScheduleDragConfirmDialog
                schoolSlug={schoolSlug}
                draft={scheduleDraft}
                weeklyAvailability={weeklyAvailability}
                dateExceptions={dateExceptions}
                onClose={() => setDraft(null)}
            />
            <DateExceptionDragConfirmDialog
                schoolSlug={schoolSlug}
                draft={exceptionDraft}
                dateExceptions={dateExceptions}
                onClose={() => setDraft(null)}
            />
            <BookableSlotDragConfirmDialog
                schoolSlug={schoolSlug}
                draft={bookableSlotDraft}
                onClose={() => setDraft(null)}
            />
        </>
    );
};
