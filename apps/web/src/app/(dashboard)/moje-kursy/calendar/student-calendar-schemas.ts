import { z } from 'zod';

import {
    scheduleCalendarEventBaseShape,
    scheduleCalendarLegendItemShape,
} from '@/lib/calendar/event-schema';

const studentCalendarEventTypeSchema = z.enum(['lesson', 'bookable_slot']);

const rawStudentCalendarEventSchema = z.object({
    ...scheduleCalendarEventBaseShape,
    type: studentCalendarEventTypeSchema,
    vehicleName: z.string().optional(),
    category: z.string().optional(),
    // Lesson-only metadata.
    isOwnLesson: z.boolean().optional(),
    // Bookable-slot-only metadata.
    bookableSlotUuid: z.uuid().optional(),
    vehicleUuid: z.uuid().optional(),
    durationMinutes: z.number().int().optional(),
    canReserve: z.boolean().optional(),
});

const rawStudentCalendarLegendItemSchema = z.object(
    scheduleCalendarLegendItemShape,
);

export const rawStudentCalendarRangeSchema = z.object({
    courseUuid: z.uuid(),
    // Null when the course has no course-level assigned instructor yet: the
    // learner's own lessons still render, only new bookable slots are absent.
    instructorUuid: z.uuid().nullable(),
    instructorName: z.string().nullable(),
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
