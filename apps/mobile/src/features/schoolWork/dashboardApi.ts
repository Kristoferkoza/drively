import { z } from 'zod';

import { fetchValidated } from '@/lib/api/client';

// The dashboard serializer returns a large payload; this keeps the manager summaries
// and Zod strips the rest. Each summary is permission-gated on the backend and comes
// back ZEROED rather than omitted, so the UI gates each card: a zeroed card misleads.
const dashboardStudentsSchema = z.object({
    activeStudents: z.number().int(),
    newStudentsThisMonth: z.number().int(),
    unassignedActiveStudents: z.number().int(),
});

const dashboardStaffSchema = z.object({
    totalCount: z.number().int(),
    presentCount: z.number().int(),
    absentCount: z.number().int(),
    pendingCount: z.number().int(),
});

const dashboardVehiclesSchema = z.object({
    allCount: z.number().int(),
    availableCount: z.number().int(),
    inServiceCount: z.number().int(),
    retiredCount: z.number().int(),
});

const dashboardReviewsSchema = z.object({
    averageRating: z.number(),
    passRate: z.number().int(),
    allCount: z.number().int(),
    publicCount: z.number().int(),
    pendingCount: z.number().int(),
    hiddenCount: z.number().int(),
    // latestReviews[] omitted here, the reviews screen renders it (G stack).
});

// Compact projection of the lesson serializer, only what a dashboard row shows. The
// backend caps these lists at six each, so they are lists to render, NOT totals.
const dashboardLessonSchema = z.object({
    uuid: z.string(),
    date: z.string(),
    startTime: z.string(),
    endTime: z.string(),
    studentName: z.string(),
    category: z.string(),
    topicLabel: z.string(),
});

export type DashboardLesson = z.infer<typeof dashboardLessonSchema>;

export const schoolDashboardSchema = z.object({
    students: dashboardStudentsSchema,
    staff: dashboardStaffSchema,
    vehicles: dashboardVehiclesSchema,
    reviews: dashboardReviewsSchema,
    // Instructor "self" sections, populated only when the membership has
    // canTeachLessons (else empty). SCHEDULED lessons today, and past SCHEDULED
    // lessons still awaiting completion.
    myTodayLessons: z.array(dashboardLessonSchema),
    myPendingLessons: z.array(dashboardLessonSchema),
});

export type SchoolDashboard = z.infer<typeof schoolDashboardSchema>;

export function fetchSchoolDashboard(
    schoolUuid: string,
): Promise<SchoolDashboard> {
    return fetchValidated(
        schoolDashboardSchema,
        `/api/v1/schools/memberships/${schoolUuid}/dashboard/`,
    );
}
