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
} from '../../lib/schemas/calendar';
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

    // Own schedule and editable exceptions move to the foreground when
    // self-scoped, so the instructor sees them as interactive. Every other
    // resolved segment stays a background wash; the tone alone marks a blocker.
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

    // The draft splits by event family and source: a slot, a lesson, an
    // availability from the weekly schedule, or one from a day exception
    // (`source == availability_exception`).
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
