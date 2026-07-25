import { z } from 'zod';

import { drivingLessonsSchema } from '@/lib/lesson/schemas';
import { createRawSchema } from '@/lib/schemas/transforms';
import { weeklyAvailabilitySchema } from '@/lib/time';

import { staffStatsSchema } from '../(staff)/lib/schemas';
import {
    firstLessonPlanningStudentSchema,
    instructorDashboardStudentSchema,
    pendingInstructorProposalSchema,
    schoolWaitingInstructorStudentSchema,
    studentsCardStatsSchema,
} from '../(students)/lib/schemas';
import { vehiclesPreviewStatsSchema } from '../(vehicles)/lib/schemas';
import { monthlyIncomeSchema } from '../finanse/lib/monthly-income-schema';
import { schoolReviewSchema } from '../opinie/lib/schemas';
import { announcementsPreviewSchema } from '../szkola/ogloszenia/lib/preview-schemas';

export const reviewsStatsSchema = z.object({
    averageRating: z.number(),
    passRate: z.int().min(0).max(100),
    allCount: z.int().nonnegative(),
    publicCount: z.int().nonnegative(),
    pendingCount: z.int().nonnegative(),
    hiddenCount: z.int().nonnegative(),
    latestReviews: z.array(schoolReviewSchema),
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
    tomorrowLessons: drivingLessonsSchema,
    myTodayLessons: drivingLessonsSchema,
    myPendingLessons: drivingLessonsSchema,
    myStudents: z.array(instructorDashboardStudentSchema),
    studentsWaitingForInstructor: z.array(schoolWaitingInstructorStudentSchema),
    studentsWaitingForInstructorCount: z.int().nonnegative(),
    studentsWithoutFirstLesson: z.array(firstLessonPlanningStudentSchema),
    studentsWithoutFirstLessonCount: z.int().nonnegative(),
    pendingInstructorProposals: z.array(pendingInstructorProposalSchema),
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

export type ReviewsStats = z.infer<typeof reviewsStatsSchema>;
export type PricingStats = z.infer<typeof pricingStatsSchema>;
export type SchoolDashboardData = z.infer<typeof schoolDashboardSchema>;
