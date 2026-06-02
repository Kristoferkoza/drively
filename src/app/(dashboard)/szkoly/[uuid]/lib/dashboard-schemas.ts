import { z } from 'zod';

import { drivingLessonsSchema } from '@/lib/lesson/schemas';
import { createRawSchema, dateSchema } from '@/lib/schemas/transforms';
import { weeklyAvailabilitySchema } from '@/lib/time';

import { announcementsPreviewSchema } from '../(announcement)/lib/schemas';
import { monthlyIncomeSchema } from '../(finances)/lib/schemas';
import { staffStatsSchema } from '../(staff)/lib/schemas';
import { studentsCardStatsSchema } from '../(students)/lib/schemas';
import { vehiclesPreviewStatsSchema } from '../(vehicles)/lib/schemas';

export const reviewPreviewSchema = z.object({
    uuid: z.uuid(),
    authorName: z.string(),
    rating: z.int().min(1).max(5),
    date: dateSchema,
    preview: z.string(),
});

export const reviewsStatsSchema = z.object({
    averageRating: z.number(),
    reviewCount: z.int(),
    latestReviews: z.array(reviewPreviewSchema),
});

export const pricingStatsSchema = z.object({
    totalOffersCount: z.int().nonnegative(),
    activeOffersCount: z.int().nonnegative(),
    activeCategoriesCount: z.int().nonnegative(),
    acceptingEnrollmentsCount: z.int().nonnegative(),
    lowestPrice: z.number().int().nonnegative().nullable(),
});

export const schoolDashboardSchema = z.object({
    upcomingLessons: drivingLessonsSchema,
    announcements: announcementsPreviewSchema,
    students: studentsCardStatsSchema,
    staff: staffStatsSchema,
    vehicles: vehiclesPreviewStatsSchema,
    finances: z.array(monthlyIncomeSchema),
    reviews: reviewsStatsSchema,
    pricing: pricingStatsSchema,
    myAvailability: weeklyAvailabilitySchema,
    schoolAvailability: weeklyAvailabilitySchema,
});

export const rawSchoolDashboardSchema = createRawSchema(schoolDashboardSchema);

export type ReviewPreview = z.infer<typeof reviewPreviewSchema>;
export type ReviewsStats = z.infer<typeof reviewsStatsSchema>;
export type PricingStats = z.infer<typeof pricingStatsSchema>;
export type SchoolDashboardData = z.infer<typeof schoolDashboardSchema>;
