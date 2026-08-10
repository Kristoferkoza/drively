import { z } from 'zod';

import { dateTimeSchema } from '@/lib/schemas/transforms';

const driverZoneModerationStatsBreakdownItemSchema = z.object({
    value: z.string(),
    label: z.string(),
    count: z.number().int().min(0),
});

export const driverZoneModerationStatsSchema = z.object({
    pendingSubmissionsCount: z.number().int().min(0),
    changesRequestedCount: z.number().int().min(0),
    publishedLast7DaysCount: z.number().int().min(0),
    rejectedLast7DaysCount: z.number().int().min(0),
    archivedLast7DaysCount: z.number().int().min(0),
    averageReviewHours: z.number().nonnegative().nullable(),
    oldestPendingSubmissionCreatedAt: dateTimeSchema.nullable(),
    pendingByKind: z.array(driverZoneModerationStatsBreakdownItemSchema),
    rejectionReasons: z.array(driverZoneModerationStatsBreakdownItemSchema),
});

export type DriverZoneModerationStats = z.infer<
    typeof driverZoneModerationStatsSchema
>;
