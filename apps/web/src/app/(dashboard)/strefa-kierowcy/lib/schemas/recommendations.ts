import { z } from 'zod';

import { driverZonePostSchema } from './posts';

const driverZoneRecommendationSectionIdSchema = z.enum([
    'MATERIALS',
    'LEGAL_UPDATES',
]);

const driverZoneRecommendationPreferenceSummarySchema = z.object({
    city: z.string(),
    courseStage: z.string(),
    courseStageLabel: z.string(),
    licenseCategories: z.array(z.string()),
    topics: z.array(z.string()),
    learningCategories: z.array(z.string()),
    hasPreferences: z.boolean(),
});

const driverZoneRecommendationSectionSchema = z.object({
    id: driverZoneRecommendationSectionIdSchema,
    title: z.string(),
    description: z.string(),
    reason: z.string(),
    items: z.array(driverZonePostSchema),
    totalCount: z.number().int().min(0),
    emptyTitle: z.string(),
    emptyDescription: z.string(),
});

export const driverZoneRecommendationsResponseSchema = z.object({
    preferenceSummary: driverZoneRecommendationPreferenceSummarySchema,
    sections: z.array(driverZoneRecommendationSectionSchema),
});

export type DriverZoneRecommendationSection = z.infer<
    typeof driverZoneRecommendationSectionSchema
>;
export type DriverZoneRecommendationsResponse = z.infer<
    typeof driverZoneRecommendationsResponseSchema
>;
