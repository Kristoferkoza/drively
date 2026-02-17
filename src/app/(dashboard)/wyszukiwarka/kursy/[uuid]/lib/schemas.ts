import { z } from 'zod';

import { licenseCategoryCodeSchema } from '@/lib/category';
import { createRawSchema } from '@/lib/schemas/transforms';

export const courseExtraSchema = z.object({
    id: z.string().min(1),
    name: z.string().min(1),
    description: z.string().min(1).optional(),
    price: z.int().min(0),
});

export type CourseExtra = z.infer<typeof courseExtraSchema>;

export const instructorSchema = z.object({
    id: z.string().min(1),
    firstName: z.string().min(1),
    lastName: z.string().min(1),

    // optional UI fields (nice-to-have, not required by your current view directly)
    avatarUrl: z.url().optional(),
    rating: z.number().min(0).max(5).optional(),

    /**
     * Categories the instructor can teach (used for filtering in the UI).
     */
    categories: z.array(licenseCategoryCodeSchema).min(1),
});

export type Instructor = z.infer<typeof instructorSchema>;

export const courseSchema = z
    .object({
        uuid: z.uuid(),
        category: licenseCategoryCodeSchema,

        basePrice: z.int().min(0),
        theoryHours: z.int().min(0),
        practiceHours: z.int().min(0),

        extras: z.array(courseExtraSchema),

        installmentAvailable: z.boolean(),
        installmentMonths: z.int().min(1).optional(),
    })
    .refine((c) => !c.installmentAvailable || !!c.installmentMonths, {
        path: ['installmentMonths'],
        error: 'installmentMonths is required when installmentAvailable is true',
    })
    .refine((c) => c.installmentAvailable || !c.installmentMonths, {
        path: ['installmentMonths'],
        error: 'installmentMonths must be empty when installmentAvailable is false',
    });

export type Course = z.infer<typeof courseSchema>;

export const drivingSchoolSchema = z.object({
    uuid: z.uuid(),
    name: z.string().min(1),
    imageUrl: z.url().optional(),
    rating: z.int().min(0).max(5).optional(),
    passRate: z.int().min(0).max(100).optional(),
    address: z.string().min(1).optional(),
    city: z.string().min(1).optional(),
    categories: z.array(licenseCategoryCodeSchema).min(1).optional(),

    courses: z.array(courseSchema).min(1),
    instructors: z.array(instructorSchema),
});

export type DrivingSchool = z.infer<typeof drivingSchoolSchema>;

/**
 * List response used by search screens / mocks.
 */
export const drivingSchoolsSchema = z.object({
    items: z.array(drivingSchoolSchema),
    totalCount: z.int().min(0),
});

export type DrivingSchools = z.infer<typeof drivingSchoolsSchema>;

export const rawDrivingSchoolsSchema = createRawSchema(drivingSchoolsSchema);
