import { z } from 'zod';

import { licenseCategoryCodeSchema } from '@/lib/category';
import { dateTimeSchema } from '@/lib/schemas/transforms';

export const calendarEventTypeSchema = z.enum([
    'lesson',
    'bookable_slot',
    'school_extra_availability',
    'instructor_availability',
    'school_unavailable',
    'instructor_unavailable',
]);

export const calendarEventToneSchema = z.enum([
    'primary',
    'secondary',
    'success',
    'warning',
    'destructive',
    'muted',
    'info',
]);

const preferredLessonDurationMinutesSchema = z.union([
    z.literal(60),
    z.literal(90),
    z.literal(120),
]);

export const rawSchoolCalendarInstructorSchema = z.object({
    uuid: z.uuid(),
    name: z.string(),
    email: z.email(),
    categories: z.array(licenseCategoryCodeSchema),
    preferredLessonDurationMinutes: preferredLessonDurationMinutesSchema,
    isCurrentUser: z.boolean(),
});

export const rawSchoolCalendarEventSchema = z.object({
    type: calendarEventTypeSchema,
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
    tone: calendarEventToneSchema,
    note: z.string(),
    isBlocking: z.boolean(),
    source: z.string(),
    instructorUuid: z.uuid().nullable(),
    instructorName: z.string(),
    studentName: z.string().optional(),
    vehicleName: z.string().optional(),
    category: licenseCategoryCodeSchema.optional(),
    courseEnrollmentUuid: z.uuid().nullable().optional(),
    drivingHourBalanceUuid: z.uuid().nullable().optional(),
});

export const rawSchoolCalendarLegendItemSchema = z.object({
    type: z.string(),
    label: z.string(),
});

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
export type SchoolCalendarEventType = z.infer<typeof calendarEventTypeSchema>;
export type SchoolCalendarEventTone = z.infer<typeof calendarEventToneSchema>;
