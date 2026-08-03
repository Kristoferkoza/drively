import { z } from 'zod';

import {
    scheduleCalendarEventBaseShape,
    scheduleCalendarLegendItemShape,
} from '@/lib/calendar/event-schema';

const rawUserCalendarEventSchema = z.object({
    ...scheduleCalendarEventBaseShape,
    // The aggregate calendar spans every school the user belongs to, so its
    // event types are the union of all of them and stay an open string.
    type: z.string(),
    schoolUuid: z.string(),
    schoolName: z.string(),
    roleLabel: z.string(),
    sourceLabel: z.string(),
    manageable: z.boolean(),
    sourceContextKind: z.enum(['course', 'school']),
    sourceContextUuid: z.string(),
});

const rawUserCalendarLegendItemSchema = z.object({
    ...scheduleCalendarLegendItemShape,
    defaultHidden: z.boolean(),
});

export const rawUserCalendarRangeSchema = z.object({
    dateFrom: z.iso.date(),
    dateTo: z.iso.date(),
    timezone: z.string(),
    events: z.array(rawUserCalendarEventSchema),
    legend: z.array(rawUserCalendarLegendItemSchema),
});

export type UserCalendarEvent = z.infer<typeof rawUserCalendarEventSchema>;
export type UserCalendarRange = z.infer<typeof rawUserCalendarRangeSchema>;
