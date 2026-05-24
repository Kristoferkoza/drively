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

export const rawSchoolAvailabilitySchema = createRawSchema(
    schoolAvailabilitySchema,
);
export const rawInstructorAvailabilityProfileSchema = createRawSchema(
    instructorAvailabilityProfileSchema,
);

export type AvailabilityDateException = z.infer<
    typeof availabilityDateExceptionSchema
>;
export type InstructorAvailabilityProfile = z.infer<
    typeof instructorAvailabilityProfileSchema
>;
export type SchoolAvailability = z.infer<typeof schoolAvailabilitySchema>;
