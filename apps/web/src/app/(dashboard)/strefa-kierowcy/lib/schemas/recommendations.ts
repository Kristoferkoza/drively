import { z } from 'zod';

import { driverZonePostSchema } from './posts';

export const driverZoneRecommendationSectionIdSchema = z.enum([
    'MATERIALS',
    'JOB_OFFERS',
    'LEGAL_UPDATES',
]);

export const driverZoneRecommendationPreferenceSummarySchema = z.object({
    city: z.string(),
    courseStage: z.string(),
    courseStageLabel: z.string(),
    licenseCategories: z.array(z.string()),
    topics: z.array(z.string()),
    learningCategories: z.array(z.string()),
    jobOfferTypes: z.array(z.string()),
    interestedInJobOffers: z.boolean().default(true),
    hasPreferences: z.boolean(),
});

export const driverZoneRecommendationSectionSchema = z.object({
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

export type DriverZoneRecommendationPreferenceSummary = z.infer<
    typeof driverZoneRecommendationPreferenceSummarySchema
>;
export type DriverZoneRecommendationSection = z.infer<
    typeof driverZoneRecommendationSectionSchema
>;
export type DriverZoneRecommendationsResponse = z.infer<
    typeof driverZoneRecommendationsResponseSchema
>;
