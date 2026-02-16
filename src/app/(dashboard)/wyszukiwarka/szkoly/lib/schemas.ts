import z from 'zod';

import { licenseCategoryCodeSchema } from '@/lib/category';
import { createRawSchema } from '@/lib/schemas/transforms';

export const courseSchema = z.object({
    uuid: z.uuid(),
    category: licenseCategoryCodeSchema,
    basePrice: z.coerce.number().nonnegative(),
});

export const schoolSchema = z.object({
    uuid: z.uuid(),
    name: z.string(),
    imageUrl: z.string(),
    rating: z.int(),
    passRate: z.int(),
    address: z.string(),
    city: z.string(),
    categories: z.array(licenseCategoryCodeSchema),
    courses: z.array(courseSchema),
});

export const schoolsSchema = z.object({
    items: z.array(schoolSchema),
    totalCount: z.int(),
});

export const rawSchoolsSchema = createRawSchema(schoolsSchema);

export type Course = z.infer<typeof courseSchema>;
export type DrivingSchool = z.infer<typeof schoolSchema>;
export type DrivingSchools = z.infer<typeof schoolsSchema>;
