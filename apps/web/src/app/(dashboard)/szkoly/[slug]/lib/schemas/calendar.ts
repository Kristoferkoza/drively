import { z } from 'zod';

import {
    scheduleCalendarEventBaseShape,
    scheduleCalendarLegendItemShape,
} from '@/lib/calendar/event-schema';
import { licenseCategoryCodeSchema } from '@/lib/category';

const calendarEventTypeSchema = z.enum([
    'lesson',
    'bookable_slot',
    'availability_segment',
]);

const preferredLessonDurationMinutesSchema = z.union([
    z.literal(60),
    z.literal(90),
    z.literal(120),
]);

const rawSchoolCalendarInstructorSchema = z.object({
    uuid: z.uuid(),
    name: z.string(),
    email: z.email(),
    categories: z.array(licenseCategoryCodeSchema),
    preferredLessonDurationMinutes: preferredLessonDurationMinutesSchema,
    isCurrentUser: z.boolean(),
    // The backend decides who may generate, add, hide or move this instructor's slots.
    canManageSlots: z.boolean(),
});

const rawSchoolCalendarEventSchema = z.object({
    ...scheduleCalendarEventBaseShape,
    type: calendarEventTypeSchema,
    studentName: z.string().optional(),
    vehicleName: z.string().optional(),
    category: licenseCategoryCodeSchema.optional(),
    courseEnrollmentUuid: z.uuid().nullable().optional(),
    drivingHourBalanceUuid: z.uuid().nullable().optional(),
    // The backend's completion rule, true only once the lesson is due.
    canComplete: z.boolean().optional(),
});

const rawSchoolCalendarLegendItemSchema = z.object(
    scheduleCalendarLegendItemShape,
);

export const rawSchoolCalendarInstructorPreferencesSchema = z.object({
    instructorUuid: z.uuid(),
    preferredLessonDurationMinutes: preferredLessonDurationMinutesSchema,
});

export const rawSchoolCalendarRangeSchema = z.object({
    schoolUuid: z.uuid(),
    schoolName: z.string(),
    dateFrom: z.iso.date(),
    dateTo: z.iso.date(),
    timezone: z.string(),
    instructors: z.array(rawSchoolCalendarInstructorSchema),
    events: z.array(rawSchoolCalendarEventSchema),
    legend: z.array(rawSchoolCalendarLegendItemSchema),
});

export type SchoolCalendarInstructor = z.infer<
    typeof rawSchoolCalendarInstructorSchema
>;
export type SchoolCalendarInstructorPreferences = z.infer<
    typeof rawSchoolCalendarInstructorPreferencesSchema
>;
export type SchoolCalendarEvent = z.infer<typeof rawSchoolCalendarEventSchema>;
export type SchoolCalendarRange = z.infer<typeof rawSchoolCalendarRangeSchema>;
