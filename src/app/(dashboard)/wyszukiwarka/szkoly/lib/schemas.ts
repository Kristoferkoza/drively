import z from 'zod';

import { licenseCategoryCodeSchema } from '@/lib/category';
import { createRawSchema } from '@/lib/schemas/transforms';

export const courseSchema = z.object({
    uuid: z.uuid(),
    category: licenseCategoryCodeSchema,
    basePrice: z.coerce.number().nonnegative(),
    theoryHours: z.coerce.number().int().optional(),
    practiceHours: z.coerce.number().int().optional(),
    installmentsAvailable: z.boolean().optional(),
});

export const schoolLocationSchema = z.object({
    latitude: z.number(),
    longitude: z.number(),
    googleMapsUrl: z.url(),
});

export const schoolSchema = z.object({
    uuid: z.uuid(),
    name: z.string(),
    imageUrl: z.string(),
    rating: z.coerce.number(),
    passRate: z.coerce.number().int(),
    address: z.string(),
    city: z.string(),
    categories: z.array(licenseCategoryCodeSchema),
    courses: z.array(courseSchema),
    location: schoolLocationSchema.nullable(),
    distanceKm: z.number().nullable().optional().default(null),
    isRegistryVerified: z.boolean().optional().default(false),
});

export const schoolsSchema = z.object({
    items: z.array(schoolSchema),
    totalCount: z.coerce.number().int(),
});

export const rawSchoolsSchema = createRawSchema(schoolsSchema);

export type Course = z.infer<typeof courseSchema>;
export type SchoolLocation = z.infer<typeof schoolLocationSchema>;
export type DrivingSchool = z.infer<typeof schoolSchema>;
export type DrivingSchools = z.infer<typeof schoolsSchema>;
