import { z } from 'zod';

import { reviewSchema } from '@/components/reviews/schemas';

import { drivingLessonsSchema } from '@/lib/lesson/schemas';
import { createRawSchema } from '@/lib/schemas/transforms';
import { weeklyAvailabilitySchema } from '@/lib/time';

import { staffStatsSchema } from '../../(staff)/lib/schemas';
import {
    firstLessonPlanningStudentSchema,
    instructorDashboardStudentSchema,
    pendingInstructorProposalSchema,
    schoolWaitingInstructorStudentSchema,
    studentsCardStatsSchema,
} from '../../(students)/lib/schemas';
import { vehiclesPreviewStatsSchema } from '../../(vehicles)/lib/schemas';
import { monthlyIncomeSchema } from '../../finanse/lib/monthly-income-schema';
import { announcementsPreviewSchema } from '../../szkola/ogloszenia/lib/schemas/preview';

const reviewsStatsSchema = z.object({
    averageRating: z.number(),
    passRate: z.int().min(0).max(100),
    allCount: z.int().nonnegative(),
    publicCount: z.int().nonnegative(),
    pendingCount: z.int().nonnegative(),
    hiddenCount: z.int().nonnegative(),
    latestReviews: z.array(reviewSchema),
});

const pricingStatsSchema = z.object({
    totalOffersCount: z.int().nonnegative(),
    activeOffersCount: z.int().nonnegative(),
    activeCategoriesCount: z.int().nonnegative(),
    acceptingEnrollmentsCount: z.int().nonnegative(),
    lowestPrice: z.number().int().nonnegative().nullable(),
});

// Every list is a capped preview; its *Count is the whole set a tile states.
const schoolDashboardSchema = z.object({
    upcomingLessons: drivingLessonsSchema,
    upcomingLessonsCount: z.int().nonnegative(),
    tomorrowLessons: drivingLessonsSchema,
    tomorrowLessonsCount: z.int().nonnegative(),
    todayLessonsCount: z.int().nonnegative(),
    myTodayLessons: drivingLessonsSchema,
    pendingLessons: drivingLessonsSchema,
    pendingLessonsCount: z.int().nonnegative(),
    myPendingLessons: drivingLessonsSchema,
    myStudents: z.array(instructorDashboardStudentSchema),
    studentsWaitingForInstructor: z.array(schoolWaitingInstructorStudentSchema),
    studentsWaitingForInstructorCount: z.int().nonnegative(),
    studentsWithoutFirstLesson: z.array(firstLessonPlanningStudentSchema),
    studentsWithoutFirstLessonCount: z.int().nonnegative(),
    pendingInstructorProposals: z.array(pendingInstructorProposalSchema),
    pendingInstructorProposalsCount: z.int().nonnegative(),
    // Past the service report's targets, so the attention band shows what waits too long.
    overdueMessagesCount: z.int().nonnegative(),
    overdueDocumentationCount: z.int().nonnegative(),
    // The case inbox's own counts; null for a reader the inbox refuses.
    operationsInboxCount: z.int().nonnegative().nullable(),
    operationsInboxOverdueCount: z.int().nonnegative().nullable(),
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

export type SchoolDashboardData = z.infer<typeof schoolDashboardSchema>;
