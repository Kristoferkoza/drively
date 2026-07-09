import { z } from 'zod';

import { dateTimeSchema } from '@/lib/schemas/transforms';

/**
 * Student calendar event tones.
 *
 * The backend already chooses a semantic tone per event, so the frontend only
 * validates the allowed set instead of re-deriving colors from event types.
 */
export const studentCalendarEventToneSchema = z.enum([
    'primary',
    'secondary',
    'success',
    'warning',
    'destructive',
    'muted',
    'info',
]);

export const studentCalendarEventTypeSchema = z.enum([
    'lesson',
    'bookable_slot',
]);

export const rawStudentCalendarEventSchema = z.object({
    type: studentCalendarEventTypeSchema,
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
    tone: studentCalendarEventToneSchema,
    note: z.string(),
    isBlocking: z.boolean(),
    source: z.string(),
    instructorUuid: z.uuid().nullable(),
    instructorName: z.string(),
    vehicleName: z.string().optional(),
    category: z.string().optional(),
    // Lesson-only metadata.
    isOwnLesson: z.boolean().optional(),
    proposalActionable: z.boolean().optional(),
    // Bookable-slot-only metadata.
    bookableSlotUuid: z.uuid().optional(),
    vehicleUuid: z.uuid().optional(),
    durationMinutes: z.number().int().optional(),
    canReserve: z.boolean().optional(),
});

export const rawStudentCalendarLegendItemSchema = z.object({
    type: z.string(),
    label: z.string(),
});

export const rawStudentCalendarRangeSchema = z.object({
    courseUuid: z.uuid(),
    instructorUuid: z.uuid(),
    instructorName: z.string(),
    category: z.string(),
    dateFrom: z.iso.date(),
    dateTo: z.iso.date(),
    timezone: z.string(),
    bookablePracticeUnits: z.number(),
    cancellationPolicyHours: z.number().int().min(0),
    events: z.array(rawStudentCalendarEventSchema),
    legend: z.array(rawStudentCalendarLegendItemSchema),
});

export type StudentCalendarEvent = z.infer<
    typeof rawStudentCalendarEventSchema
>;
export type StudentCalendarRange = z.infer<
    typeof rawStudentCalendarRangeSchema
>;
export type StudentCalendarEventType = z.infer<
    typeof studentCalendarEventTypeSchema
>;
