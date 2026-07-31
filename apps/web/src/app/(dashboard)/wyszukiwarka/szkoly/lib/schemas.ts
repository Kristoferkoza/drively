import z from 'zod';

import { licenseCategoryCodeSchema } from '@/lib/category';
import { COURSE_VARIANT_TYPES } from '@/lib/course-variants';
import { createRawSchema } from '@/lib/schemas/transforms';

const courseVariantSchema = z.object({
    uuid: z.uuid(),
    variantType: z.enum(COURSE_VARIANT_TYPES),
    name: z.string(),
    description: z.string().optional().default(''),
    price: z.coerce.number().nonnegative(),
    theoryHours: z.coerce.number().int().optional(),
    practiceHours: z.coerce.number().int().optional(),
    isDefault: z.boolean().optional().default(false),
    acceptsEnrollments: z.boolean().optional().default(true),
});

const courseSchema = z.object({
    uuid: z.uuid(),
    category: licenseCategoryCodeSchema,
    basePrice: z.coerce.number().nonnegative(),
    theoryHours: z.coerce.number().int().optional(),
    practiceHours: z.coerce.number().int().optional(),
    installmentsAvailable: z.boolean().optional(),
    variants: z.array(courseVariantSchema).optional().default([]),
});

const schoolLocationSchema = z.object({
    latitude: z.number(),
    longitude: z.number(),
    googleMapsUrl: z.url(),
});

// The nearest free lesson slot, when the school publishes a schedule at all.
// Null is the normal answer: a school imported from the register has no Drively
// account, so the card offers contact instead of a date (L26-DISC-02).
const nearestAvailabilitySchema = z.object({
    date: z.string(),
    startsAt: z.string(),
    // The day the school last moved its schedule, which is what makes the date
    // above worth trusting. Null when no slot carries a timestamp.
    scheduleUpdatedAt: z.string().nullable(),
});

export type NearestAvailability = z.infer<typeof nearestAvailabilitySchema>;

export const schoolSchema = z.object({
    uuid: z.uuid(),
    name: z.string(),
    imageUrl: z.string(),
    logoUrl: z.string(),
    rating: z.coerce.number(),
    passRate: z.coerce.number().int(),
    address: z.string(),
    city: z.string(),
    categories: z.array(licenseCategoryCodeSchema),
    courses: z.array(courseSchema),
    location: schoolLocationSchema.nullable(),
    distanceKm: z.number().nullable().optional().default(null),
    isRegistryVerified: z.boolean().optional().default(false),
    nearestAvailability: nearestAvailabilitySchema
        .nullable()
        .optional()
        .default(null),
});

const schoolsSchema = z.object({
    items: z.array(schoolSchema),
    totalCount: z.coerce.number().int(),
    // Set when the requested radius matched nothing and the backend ignored it
    // rather than claim the area has no schools. Defaulted so an older backend
    // response still parses.
    locationWidened: z.boolean().optional().default(false),
});

export const rawSchoolsSchema = createRawSchema(schoolsSchema);

export type CourseVariant = z.infer<typeof courseVariantSchema>;
export type Course = z.infer<typeof courseSchema>;
export type SchoolLocation = z.infer<typeof schoolLocationSchema>;
export type DrivingSchool = z.infer<typeof schoolSchema>;
export type DrivingSchools = z.infer<typeof schoolsSchema>;
