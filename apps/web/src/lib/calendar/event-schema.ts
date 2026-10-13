import { z } from 'zod';

import { SCHEDULE_CALENDAR_EVENT_TONES } from '@/components/schedule-calendar';

import { dateTimeSchema } from '@/lib/schemas/transforms';

/** Tone the backend picked for an event, validated against the drawable set. */
const scheduleCalendarEventToneSchema = z.enum(SCHEDULE_CALENDAR_EVENT_TONES);

// Three views of one backend builder used to repeat this block and disagreed
// whenever a field reached only two. `type` stays out on purpose: each calendar
// wants its own enum, so an unknown type fails validation instead of rendering.
export const scheduleCalendarEventBaseShape = {
    uuid: z.string(),
    date: z.iso.date(),
    startsAt: dateTimeSchema,
    endsAt: dateTimeSchema,
    startTime: z.string(),
    endTime: z.string(),
    // From the offsets: the night the clocks go back, 02:15-03:15 lasts two hours.
    durationMinutes: z.number().int(),
    title: z.string(),
    subtitle: z.string(),
    status: z.string(),
    statusLabel: z.string(),
    tone: scheduleCalendarEventToneSchema,
    note: z.string(),
    isBlocking: z.boolean(),
    source: z.string(),
    instructorUuid: z.uuid().nullable(),
    instructorName: z.string(),
} as const;

/** Legend row as the backend sends it, before the UI adds its texture key. */
export const scheduleCalendarLegendItemShape = {
    type: z.string(),
    label: z.string(),
} as const;

/** Derived from the shape rather than written out again, so mapper and schema cannot drift. */
export type ScheduleCalendarEventSource = z.infer<
    z.ZodObject<typeof scheduleCalendarEventBaseShape>
> & { type: string };
