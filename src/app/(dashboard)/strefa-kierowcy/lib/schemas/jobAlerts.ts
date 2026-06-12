import { z } from 'zod';

import { dateTimeSchema } from '@/lib/schemas/transforms';

import {
    driverZoneJobContractTypeSchema,
    driverZoneJobExperienceLevelSchema,
    driverZoneJobOfferTypeSchema,
    driverZoneJobWorkModeSchema,
} from './enums';

export const driverZoneJobAlertSchema = z.object({
    uuid: z.uuid(),
    name: z.string(),
    city: z.string(),
    licenseCategory: z.string(),
    jobOfferType: z.union([driverZoneJobOfferTypeSchema, z.literal('')]),
    jobContractType: z.union([driverZoneJobContractTypeSchema, z.literal('')]),
    jobWorkMode: z.union([driverZoneJobWorkModeSchema, z.literal('')]),
    jobExperienceLevel: z.union([
        driverZoneJobExperienceLevelSchema,
        z.literal(''),
    ]),
    isActive: z.boolean(),
    lastNotifiedAt: dateTimeSchema.nullable(),
    createdAt: dateTimeSchema,
    updatedAt: dateTimeSchema,
});

export const driverZoneJobAlertsResponseSchema = z.object({
    items: z.array(driverZoneJobAlertSchema),
});

export type DriverZoneJobAlert = z.infer<typeof driverZoneJobAlertSchema>;
export type DriverZoneJobAlertsResponse = z.infer<
    typeof driverZoneJobAlertsResponseSchema
>;
