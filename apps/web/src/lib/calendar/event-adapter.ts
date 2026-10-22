import type {
    ScheduleCalendarEvent,
    ScheduleCalendarEventDetail,
    ScheduleCalendarEventTone,
    ScheduleCalendarLegendItem,
} from '@/components/schedule-calendar';

import {
    getLessonCalendarEventPattern,
    lessonCalendarPatternLegend,
} from '@/lib/lesson/calendar-pattern';

import type { ScheduleCalendarEventSource } from './event-schema';

// Every calendar used to hand-copy these fields, so one added to the backend
// reached whichever adapter its author opened and nothing threw. The backend sends
// `''` for absent optional text, so collapsing it to `undefined` is safe.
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

// Each calendar names the tones of its own types, so the shared legend never learns them.
// Only type, label and tone pass through; a row hiding several types (`eventTypes`) is built by hand.
export const toLessonCalendarLegend = (
    legend: readonly { type: string; label: string }[],
    tones: ReadonlyMap<string, ScheduleCalendarEventTone>,
): ScheduleCalendarLegendItem[] => [
    ...legend.map(({ type, label }) => {
        const tone = tones.get(type);
        return tone ? { type, label, tone } : { type, label };
    }),
    ...lessonCalendarPatternLegend,
];

/** Declaring the rows and filtering once makes absent a rule, not a habit each adapter keeps. */
export const buildScheduleCalendarEventDetails = (
    rows: readonly { label: string; value: string | undefined }[],
): ScheduleCalendarEventDetail[] =>
    rows
        .filter((row): row is { label: string; value: string } => !!row.value)
        .map(({ label, value }) => ({ label, value }));
