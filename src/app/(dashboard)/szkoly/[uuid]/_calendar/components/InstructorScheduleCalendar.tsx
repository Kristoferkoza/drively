'use client';

import { useState } from 'react';

import {
    SCHEDULE_CALENDAR_HIDDEN_LEGEND_TYPES_PARAM_NAME,
    ScheduleCalendar,
    isScheduleCalendarEventEditable,
    type ScheduleCalendarEventDraft,
    type ScheduleCalendarLegendItem,
} from '@/components/schedule-calendar';

import type { LessonSchedulingOptions } from '@/lib/lesson/schemas';

import type {
    SchoolCalendarEvent,
    SchoolCalendarInstructor,
} from '../../lib/calendar-schemas';
import { createBookableSlotCalendarRenderers } from './BookableSlotCalendarActions';
import { LessonDragConfirmDialog } from './LessonDragConfirmDialog';

interface InstructorScheduleCalendarProps {
    schoolUuid: string;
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
    schoolUuid,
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
}: InstructorScheduleCalendarProps) => {
    const [draft, setDraft] = useState<ScheduleCalendarEventDraft | null>(null);

    const { renderEventActions, renderEmptySlotAction } =
        createBookableSlotCalendarRenderers({
            schoolUuid,
            canManageBookableSlots,
            selectedInstructorUuid,
            instructors,
            calendarEvents: events,
            lessonSchedulingOptions,
        });

    return (
        <>
            <ScheduleCalendar
                selectedDay={selectedDay}
                weekDays={weekDays}
                selectedDate={selectedDate}
                events={events}
                legend={legend}
                legendFilterParamName={
                    SCHEDULE_CALENDAR_HIDDEN_LEGEND_TYPES_PARAM_NAME
                }
                emptyTitle={emptyTitle}
                emptyDescription={emptyDescription}
                renderEventActions={renderEventActions}
                renderEmptySlotAction={renderEmptySlotAction}
                isEventEditable={isScheduleCalendarEventEditable}
                onEventDraftChange={setDraft}
            />
            <LessonDragConfirmDialog
                schoolUuid={schoolUuid}
                draft={draft}
                onClose={() => setDraft(null)}
            />
        </>
    );
};
