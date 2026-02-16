// src/lib/school/schemas.ts
import z from 'zod';

import { licenseCategoryCodeSchema } from '@/lib/category';
import { createRawSchema, dateSchema } from '@/lib/schemas/transforms';

/**
 * Course (used in School details + pricing preview)
 */
export const courseSchema = z.object({
    uuid: z.uuid(),
    category: licenseCategoryCodeSchema,
    basePrice: z.number(),

    theoryHours: z.number().int(),
    practiceHours: z.number().int(),
    installmentsAvailable: z.boolean(),
});

/**
 * Instructor (used in SchoolInstructorsCard)
 */
export const instructorSchema = z.object({
    uuid: z.uuid(),
    name: z.string(),
    avatarUrl: z.string().nullable(),

    rating: z.number().min(0).max(5),
    experience: z.number().int(),
    categories: z.array(licenseCategoryCodeSchema),
});

/**
 * Vehicle (used in SchoolVehiclesCard)
 */
export const vehicleSchema = z.object({
    uuid: z.uuid(),
    brand: z.string(),
    model: z.string(),
    year: z.number().int(),
    licenseCategory: licenseCategoryCodeSchema,
});

/**
 * Review (used in SchoolReviewsCard + ReviewCard)
 */
export const reviewSchema = z.object({
    uuid: z.uuid(),
    authorName: z.string(),
    authorAvatarUrl: z.string().nullable(),
    category: licenseCategoryCodeSchema,

    rating: z.number().int().min(0).max(5),
    date: dateSchema,

    comment: z.string(),
});

/**
 * School Details (used in SchoolDetails page)
 */
export const drivingSchoolDetailsSchema = z.object({
    uuid: z.uuid(),
    name: z.string(),
    imageUrl: z.string(),

    rating: z.number().min(0).max(5),
    reviewCount: z.number().int(),
    passRate: z.number().int().min(0).max(100),

    address: z.string(),
    city: z.string(),

    categories: z.array(licenseCategoryCodeSchema),
    description: z.string(),

    phone: z.string(),
    email: z.email(),
    website: z.string().nullable(),
    openingHours: z.string(),

    instructors: z.array(instructorSchema),
    vehicles: z.array(vehicleSchema),
    reviews: z.array(reviewSchema),
    courses: z.array(courseSchema),
});

export const rawDrivingSchoolDetailsSchema = createRawSchema(
    drivingSchoolDetailsSchema,
);

export type DrivingSchoolDetails = z.infer<typeof drivingSchoolDetailsSchema>;
export type Course = z.infer<typeof courseSchema>;
export type Vehicle = z.infer<typeof vehicleSchema>;
export type Review = z.infer<typeof reviewSchema>;
export type Instructor = z.infer<typeof instructorSchema>;
