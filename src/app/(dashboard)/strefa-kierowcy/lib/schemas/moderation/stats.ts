import { z } from 'zod';

import { dateTimeSchema } from '@/lib/schemas/transforms';

import { driverZonePostKindSchema } from '../enums';

export const driverZoneModerationStatsBreakdownItemSchema = z.object({
    value: z.string(),
    label: z.string(),
    count: z.number().int().min(0),
});

export const driverZoneModerationStatsMostReportedPostSchema = z.object({
    uuid: z.uuid(),
    title: z.string(),
    kind: driverZonePostKindSchema,
    kindLabel: z.string(),
    reportCount: z.number().int().min(0),
});

export const driverZoneModerationStatsSchema = z.object({
    pendingSubmissionsCount: z.number().int().min(0),
    changesRequestedCount: z.number().int().min(0),
    reportedPostsCount: z.number().int().min(0),
    openReportsCount: z.number().int().min(0),
    publishedLast7DaysCount: z.number().int().min(0),
    rejectedLast7DaysCount: z.number().int().min(0),
    archivedLast7DaysCount: z.number().int().min(0),
    averageReviewHours: z.number().nonnegative().nullable(),
    oldestPendingSubmissionCreatedAt: dateTimeSchema.nullable(),
    mostReportedPost:
        driverZoneModerationStatsMostReportedPostSchema.nullable(),
    pendingByKind: z.array(driverZoneModerationStatsBreakdownItemSchema),
    rejectionReasons: z.array(driverZoneModerationStatsBreakdownItemSchema),
});

export type DriverZoneModerationStatsBreakdownItem = z.infer<
    typeof driverZoneModerationStatsBreakdownItemSchema
>;
export type DriverZoneModerationStatsMostReportedPost = z.infer<
    typeof driverZoneModerationStatsMostReportedPostSchema
>;
export type DriverZoneModerationStats = z.infer<
    typeof driverZoneModerationStatsSchema
>;
