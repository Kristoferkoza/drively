import { z } from 'zod';

import { dateTimeSchema } from '@/lib/schemas/transforms';

import { driverZoneContentFieldsSchema } from './content-fields';
import { driverZoneFilterOptionSchema } from './shared';

export const driverZonePostSchema = driverZoneContentFieldsSchema.extend({
    sourceLabel: z.string(),
    sourceUrl: z.string(),
    isSaved: z.boolean(),
    isCompleted: z.boolean(),
    isFeatured: z.boolean(),
    publishedAt: dateTimeSchema.nullable(),
});

export const driverZonePostsResponseSchema = z.object({
    items: z.array(driverZonePostSchema),
    totalCount: z.number().int().min(0),
});

export const driverZonePostFilterOptionsSchema = z.object({
    licenseCategories: z.array(driverZoneFilterOptionSchema),
    cities: z.array(driverZoneFilterOptionSchema),
    materialTypes: z.array(driverZoneFilterOptionSchema),
    learningCategories: z.array(driverZoneFilterOptionSchema),
    courseStages: z.array(driverZoneFilterOptionSchema),
    priceTypes: z.array(driverZoneFilterOptionSchema),
    materialDifficultyLevels: z.array(driverZoneFilterOptionSchema),
    materialDurationRanges: z.array(driverZoneFilterOptionSchema),
    authorVerificationStatuses: z.array(driverZoneFilterOptionSchema),
    publishedAtRanges: z.array(driverZoneFilterOptionSchema),
    effectiveFromRanges: z.array(driverZoneFilterOptionSchema),
    lastVerifiedAtRanges: z.array(driverZoneFilterOptionSchema),
    legalScopes: z.array(driverZoneFilterOptionSchema),
    legalImpactLevels: z.array(driverZoneFilterOptionSchema),
    contentFreshnessStatuses: z.array(driverZoneFilterOptionSchema),
    tags: z.array(driverZoneFilterOptionSchema),
});

export type DriverZonePost = z.infer<typeof driverZonePostSchema>;
export type DriverZonePostsResponse = z.infer<
    typeof driverZonePostsResponseSchema
>;
export type DriverZonePostFilterOptions = z.infer<
    typeof driverZonePostFilterOptionsSchema
>;
