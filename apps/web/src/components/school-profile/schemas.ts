import z from 'zod';

import {
    licenseCategoryCodeSchema,
    licenseEligibilitySchema,
} from '@/lib/category';
import { courseVariantSchema } from '@/lib/course-variants';
import {
    createRawSchema,
    dateSchema,
    dateTimeSchema,
} from '@/lib/schemas/transforms';
import { publicSchoolServiceFieldsSchema } from '@/lib/school-services';

const courseSchema = z.object({
    uuid: z.uuid(),
    category: licenseCategoryCodeSchema,
    basePrice: z.number(),
    theoryHours: z.number().int(),
    practiceHours: z.number().int(),
    installmentsAvailable: z.boolean(),
    requirements: licenseEligibilitySchema,
    variants: z.array(courseVariantSchema).optional().default([]),
    // L26-MKT-04. null is "the school never stated a capacity"; the profile
    // then says nothing about seats rather than inventing a number.
    seatsLeft: z.coerce.number().int().nullable().optional().default(null),
});

const publicSchoolServiceSchema = publicSchoolServiceFieldsSchema.extend({
    availableAsCourseAddon: z.boolean().optional().default(false),
    availableStandalone: z.boolean().optional().default(true),
});

const vehicleSchema = z.object({
    uuid: z.uuid(),
    brand: z.string(),
    model: z.string(),
    year: z.number().int(),
    licenseCategory: licenseCategoryCodeSchema,
});

const schoolLocationSchema = z.object({
    latitude: z.number(),
    longitude: z.number(),
    googleMapsUrl: z.url(),
});

const reviewSchema = z.object({
    uuid: z.uuid(),
    authorName: z.string(),
    authorAvatarUrl: z.string().nullable(),
    category: licenseCategoryCodeSchema,
    categoryName: z.string().optional().default(''),
    rating: z.number().int().min(1).max(5),
    date: dateSchema,
    comment: z.string().default(''),
});

const publicReviewRatingCountSchema = z.object({
    rating: z.number().int().min(1).max(5),
    count: z.number().int(),
});

const publicReviewCategoryCountSchema = z.object({
    code: licenseCategoryCodeSchema,
    name: z.string(),
    count: z.number().int(),
});

const publicReviewsSummarySchema = z.object({
    averageRating: z.number(),
    publicCount: z.number().int(),
    ratingCounts: z.array(publicReviewRatingCountSchema),
    categoryCounts: z.array(publicReviewCategoryCountSchema),
});

export const publicReviewsResponseSchema = z.object({
    items: z.array(reviewSchema),
    totalCount: z.number().int(),
    summary: publicReviewsSummarySchema,
});

export const drivingSchoolDetailsSchema = z.object({
    uuid: z.uuid(),
    name: z.string(),
    // Sent by the detail serializer on both routes, and needed here so the
    // profile can address an offer the way its own surface does. Optional only
    // so a response recorded before the slugs existed still parses.
    slug: z.string().optional().default(''),
    citySlug: z.string().optional().default(''),
    imageUrl: z.string(),
    logoUrl: z.string(),
    rating: z.number().min(0).max(5),
    reviewCount: z.number().int(),
    passRate: z
        .number()
        .int()
        .min(0)
        .max(100)
        .nullable()
        .optional()
        .default(null),
    address: z.string(),
    city: z.string(),
    categories: z.array(licenseCategoryCodeSchema),
    description: z.string(),
    // No `phone`, no `email` (L26-MKT-05) and no `website` (L26-MKT-07) here,
    // and that is the contract, not an omission. The public endpoint stopped
    // sending all three, and Zod strips what it does not name, so a stray field
    // cannot reach a component either.
    openingHours: z.string(),
    location: schoolLocationSchema.nullable(),
    vehicles: z.array(vehicleSchema),
    reviews: z.array(reviewSchema),
    courses: z.array(courseSchema),
    standaloneServices: z
        .array(publicSchoolServiceSchema)
        .optional()
        .default([]),
    registryNumber: z.string().optional().default(''),
    registryAuthority: z.string().optional().default(''),
    registryVerifiedAt: dateTimeSchema.nullable().optional(),
    isRegistryVerified: z.boolean().optional().default(false),
});

export const rawDrivingSchoolDetailsSchema = createRawSchema(
    drivingSchoolDetailsSchema,
);

export type DrivingSchoolDetails = z.infer<typeof drivingSchoolDetailsSchema>;
export type Course = z.infer<typeof courseSchema>;
export type PublicSchoolService = z.infer<typeof publicSchoolServiceSchema>;
export type Vehicle = z.infer<typeof vehicleSchema>;
export type Review = z.infer<typeof reviewSchema>;
export type PublicReviewsSummary = z.infer<typeof publicReviewsSummarySchema>;
export type PublicReviewsResponse = z.infer<typeof publicReviewsResponseSchema>;
