import { z } from 'zod';

import { dateTimeSchema } from '@/lib/schemas/transforms';

export const userCalendarEventToneSchema = z.enum([
    'primary',
    'secondary',
    'success',
    'warning',
    'destructive',
    'muted',
    'info',
]);

export const rawUserCalendarEventSchema = z.object({
    type: z.string(),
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
    tone: userCalendarEventToneSchema,
    note: z.string(),
    isBlocking: z.boolean(),
    source: z.string(),
    instructorUuid: z.uuid().nullable(),
    instructorName: z.string(),
    schoolUuid: z.string(),
    schoolName: z.string(),
    roleLabel: z.string(),
    sourceLabel: z.string(),
    manageable: z.boolean(),
    sourceContextKind: z.enum(['course', 'school']),
    sourceContextUuid: z.string(),
});

export const rawUserCalendarLegendItemSchema = z.object({
    type: z.string(),
    label: z.string(),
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
