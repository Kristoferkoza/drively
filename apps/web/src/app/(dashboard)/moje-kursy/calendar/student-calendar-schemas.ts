import { z } from 'zod';

import {
    scheduleCalendarEventBaseShape,
    scheduleCalendarLegendItemShape,
} from '@/lib/calendar/event-schema';
import { dateTimeSchema } from '@/lib/schemas/transforms';

const studentCalendarEventTypeSchema = z.enum(['lesson', 'bookable_slot']);
const studentLessonCancellationCostSchema = z.enum(['free', 'hours_forfeited']);

const rawStudentCalendarEventSchema = z.object({
    ...scheduleCalendarEventBaseShape,
    type: studentCalendarEventTypeSchema,
    vehicleName: z.string().optional(),
    category: z.string().optional(),
    // Both kinds: the practice hours the event takes, as the backend counts them.
    durationPracticeUnits: z.number(),
    // Lesson-only metadata. The window is the backend's answer, carried here.
    isOwnLesson: z.boolean().optional(),
    canReschedule: z.boolean().optional(),
    canCancel: z.boolean().optional(),
    cancellationCost: studentLessonCancellationCostSchema.optional(),
    freeChangeDeadlineAt: dateTimeSchema.optional(),
    // Bookable-slot-only metadata.
    bookableSlotUuid: z.uuid().optional(),
    vehicleUuid: z.uuid().optional(),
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

export const rawStudentBookableDaysSchema = z.object({
    bookableDays: z.array(z.iso.date()),
});

export type StudentCalendarEvent = z.infer<
    typeof rawStudentCalendarEventSchema
>;
export type StudentCalendarRange = z.infer<
    typeof rawStudentCalendarRangeSchema
>;
/** The first free slot after a week without one, and the last day the search reached. */
export interface NextFreeSlotLookup {
    searchedUntil: string;
    slot: Pick<StudentCalendarEvent, 'date' | 'startTime'> | null;
}
export type StudentCalendarEventType = z.infer<
    typeof studentCalendarEventTypeSchema
>;
export type StudentLessonCancellationCost = z.infer<
    typeof studentLessonCancellationCostSchema
>;
