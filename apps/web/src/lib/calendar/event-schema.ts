import { z } from 'zod';

import { SCHEDULE_CALENDAR_EVENT_TONES } from '@/components/schedule-calendar';

import { dateTimeSchema } from '@/lib/schemas/transforms';

/** Tone the backend picked for an event, validated against the drawable set. */
const scheduleCalendarEventToneSchema = z.enum(SCHEDULE_CALENDAR_EVENT_TONES);

/**
 * Fields every Drively calendar endpoint returns for an event.
 *
 * The school, learner and aggregate calendars are three views of one backend
 * builder, so their read models used to repeat this block verbatim - three
 * copies that a new backend field had to be added to three times, and that
 * quietly disagreed whenever it was added to only two. Each schema now spreads
 * this shape and declares only what is genuinely its own.
 *
 * `type` stays out on purpose: it is the one field where the calendars really
 * differ, and each one wants its own enum so an unknown event type fails
 * validation instead of reaching the grid unstyled.
 */
export const scheduleCalendarEventBaseShape = {
    uuid: z.string(),
    date: z.iso.date(),
    startsAt: dateTimeSchema,
    endsAt: dateTimeSchema,
    startTime: z.string(),
    endTime: z.string(),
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

/**
 * The validated event every calendar adapter starts from.
 *
 * Derived from the shape rather than written out again, so the mapper and the
 * schema cannot drift apart.
 */
export type ScheduleCalendarEventSource = z.infer<
    z.ZodObject<typeof scheduleCalendarEventBaseShape>
> & { type: string };
