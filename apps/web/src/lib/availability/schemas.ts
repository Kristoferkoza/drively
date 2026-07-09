import { z } from 'zod';

import { createRawSchema, dateSchema } from '@/lib/schemas/transforms';
import { weeklyAvailabilitySchema } from '@/lib/time';

export const availabilityDateExceptionSchema = z.object({
    uuid: z.uuid().optional(),
    date: dateSchema,
    from: z.string().min(1),
    to: z.string().min(1),
    isAvailable: z.boolean(),
    note: z.string().default(''),
});

export const instructorAvailabilityProfileSchema = z.object({
    uuid: z.uuid(),
    name: z.string().min(1),
    email: z.email(),
    categories: z.array(z.string()),
    weeklyAvailability: weeklyAvailabilitySchema,
    dateExceptions: z.array(availabilityDateExceptionSchema),
});

export const schoolAvailabilitySchema = z.object({
    schoolAvailability: weeklyAvailabilitySchema,
    schoolDateExceptions: z.array(availabilityDateExceptionSchema),
    instructors: z.array(instructorAvailabilityProfileSchema),
});

const availabilityPreviewTimeRangeSchema = z.object({
    from: z.string().min(1),
    to: z.string().min(1),
});

const availabilityPreviewLessonSchema = z.object({
    uuid: z.uuid(),
    date: z.string().min(1),
    from: z.string().min(1),
    to: z.string().min(1),
    studentName: z.string().min(1),
    summary: z.string().min(1),
});

const extraAvailabilityOverlapPreviewSchema = z.object({
    date: z.string().min(1),
    requestedRange: availabilityPreviewTimeRangeSchema,
    overlappingWeeklyRanges: z.array(availabilityPreviewTimeRangeSchema),
    suggestedRanges: z.array(availabilityPreviewTimeRangeSchema),
    isFullyCovered: z.boolean(),
});

export const availabilityChangePreviewSchema = z.object({
    hasLessonConflicts: z.boolean(),
    conflictingLessonsCount: z.number().int().nonnegative(),
    conflictingLessons: z.array(availabilityPreviewLessonSchema),
    extraAvailabilityOverlaps: z.array(extraAvailabilityOverlapPreviewSchema),
});

export const rawSchoolAvailabilitySchema = createRawSchema(
    schoolAvailabilitySchema,
);
export const rawInstructorAvailabilityProfileSchema = createRawSchema(
    instructorAvailabilityProfileSchema,
);
export const rawAvailabilityChangePreviewSchema = createRawSchema(
    availabilityChangePreviewSchema,
);

export type AvailabilityDateException = z.infer<
    typeof availabilityDateExceptionSchema
>;
export type AvailabilityChangePreview = z.infer<
    typeof availabilityChangePreviewSchema
>;
export type InstructorAvailabilityProfile = z.infer<
    typeof instructorAvailabilityProfileSchema
>;
export type SchoolAvailability = z.infer<typeof schoolAvailabilitySchema>;
