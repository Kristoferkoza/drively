import { z } from 'zod';

import { fetchValidated } from '@/lib/api/client';

// One entry of the unified school calendar (GET .../calendar/range/). The backend
// (SchoolCalendarEventSerializer / build_school_calendar_range) already merges
// lessons, bookable slots and availability blocks into display-ready events with
// title/subtitle/statusLabel/tone, so the agenda renders them directly. We keep
// the compact subset the agenda shows; picker (instructors[]) and legend[] are
// stripped until a screen needs them (instructor picker + slot management = later).
//
// `tone` is one of primary/secondary/success/warning/destructive/muted (kept as
// a plain string so a new backend tone degrades to the neutral fallback, never a
// crash).
export const calendarEventSchema = z.object({
    type: z.string(),
    uuid: z.string(), // may be '' for non-persisted blocks
    date: z.string(), // 'YYYY-MM-DD'
    startTime: z.string(), // 'HH:MM'
    endTime: z.string(),
    title: z.string(),
    subtitle: z.string(),
    statusLabel: z.string(),
    tone: z.string(),
});

export type CalendarEvent = z.infer<typeof calendarEventSchema>;

const calendarRangeSchema = z.object({
    events: z.array(calendarEventSchema),
});

export type CalendarRange = z.infer<typeof calendarRangeSchema>;

// dateFrom/dateTo are 'YYYY-MM-DD'; the backend caps the span at 31 days. No
// instructorUuid -> the backend scopes events to the caller's own calendar (a
// pure instructor) or a default instructor (a manager); the picker is a later PR.
export function fetchSchoolCalendarRange(
    schoolUuid: string,
    dateFrom: string,
    dateTo: string,
): Promise<CalendarRange> {
    const query = new URLSearchParams({ dateFrom, dateTo }).toString();
    return fetchValidated(
        calendarRangeSchema,
        `/api/v1/schools/memberships/${schoolUuid}/calendar/range/?${query}`,
    );
}
