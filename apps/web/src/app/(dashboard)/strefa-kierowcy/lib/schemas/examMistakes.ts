import { z } from 'zod';

import { dateTimeSchema } from '@/lib/schemas/transforms';

export const driverZoneExamMistakeSeveritySchema = z.enum([
    'LOW',
    'MEDIUM',
    'HIGH',
]);

export const driverZoneExamMistakeSchema = z.object({
    uuid: z.uuid(),
    slug: z.string(),
    title: z.string(),
    description: z.string(),
    recommendedAction: z.string(),
    materialSearchTag: z.string(),
    licenseCategory: z.string(),
    city: z.string(),
    severity: driverZoneExamMistakeSeveritySchema,
    updatedAt: dateTimeSchema,
});

export const driverZoneExamMistakesResponseSchema = z.object({
    items: z.array(driverZoneExamMistakeSchema),
});

export type DriverZoneExamMistakeSeverity = z.infer<
    typeof driverZoneExamMistakeSeveritySchema
>;
export type DriverZoneExamMistake = z.infer<typeof driverZoneExamMistakeSchema>;
export type DriverZoneExamMistakesResponse = z.infer<
    typeof driverZoneExamMistakesResponseSchema
>;
