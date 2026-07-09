import { z } from 'zod';

import { dateTimeSchema } from '@/lib/schemas/transforms';

export const driverZoneCareerGoalCostLevelSchema = z.enum([
    'LOW',
    'MEDIUM',
    'HIGH',
]);

export const driverZoneCareerGoalSchema = z.object({
    uuid: z.uuid(),
    slug: z.string(),
    title: z.string(),
    description: z.string(),
    licenseCategories: z.array(z.string()),
    requiredQualifications: z.array(z.string()),
    requiredDocuments: z.array(z.string()),
    medicalRequirements: z.array(z.string()),
    suggestedSteps: z.array(z.string()),
    estimatedTimeline: z.string(),
    costLevel: driverZoneCareerGoalCostLevelSchema,
    jobOfferType: z.string(),
    materialSearchTag: z.string(),
    updatedAt: dateTimeSchema,
});

export const driverZoneCareerGoalsResponseSchema = z.object({
    items: z.array(driverZoneCareerGoalSchema),
});

export type DriverZoneCareerGoalCostLevel = z.infer<
    typeof driverZoneCareerGoalCostLevelSchema
>;
export type DriverZoneCareerGoal = z.infer<typeof driverZoneCareerGoalSchema>;
export type DriverZoneCareerGoalsResponse = z.infer<
    typeof driverZoneCareerGoalsResponseSchema
>;
