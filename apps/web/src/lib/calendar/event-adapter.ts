import type {
    ScheduleCalendarEvent,
    ScheduleCalendarEventDetail,
    ScheduleCalendarLegendItem,
} from '@/components/schedule-calendar';

import {
    getLessonCalendarEventPattern,
    lessonCalendarPatternLegend,
} from '@/lib/lesson/calendar-pattern';

import type { ScheduleCalendarEventSource } from './event-schema';

// Every calendar used to hand-copy these fields, so one added to the backend
// reached whichever adapter its author happened to open, and nothing threw:
// one screen was simply poorer than the other. Callers spread the result and
// add what is theirs. The backend sends `''` for absent optional text and the
// calendar renders on truthiness, so collapsing it to `undefined` is safe.
export const toScheduleCalendarEventBase = (
    event: ScheduleCalendarEventSource,
): ScheduleCalendarEvent => ({
    uuid: event.uuid,
    type: event.type,
    date: event.date,
    startsAt: event.startsAt,
    startTime: event.startTime,
    endTime: event.endTime,
    title: event.title,
    subtitle: event.subtitle || undefined,
    status: event.status,
    statusLabel: event.statusLabel || undefined,
    tone: event.tone,
    note: event.note || undefined,
    instructorName: event.instructorName,
    isBlocking: event.isBlocking,
    pattern: getLessonCalendarEventPattern(event),
});

// The school lesson calendar deliberately does not use this: it filters its own
// rows and attaches `eventTypes` so one business-friendly item can hide several
// technical types. Keeping that exception visibly separate is cheaper than a
// flag on this function.
export const toLessonCalendarLegend = (
    legend: readonly { type: string; label: string }[],
): ScheduleCalendarLegendItem[] => [
    ...legend.map((item) => ({ type: item.type, label: item.label })),
    ...lessonCalendarPatternLegend,
];

/**
 * Drops detail rows the event has no value for.
 *
 * Adapters used to push rows one `if` at a time, which is where an empty string
 * slips through as a labelled blank row. Declaring the rows and filtering once
 * makes "absent" a single rule instead of a habit each adapter has to keep.
 */
export const buildScheduleCalendarEventDetails = (
    rows: readonly { label: string; value: string | undefined }[],
): ScheduleCalendarEventDetail[] =>
    rows
        .filter((row): row is { label: string; value: string } => !!row.value)
        .map(({ label, value }) => ({ label, value }));
