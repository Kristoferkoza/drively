import { z } from 'zod';

import { dateTimeSchema } from '@/lib/schemas/transforms';

import {
    driverZoneLegalImpactLevelSchema,
    driverZoneLegalUpdateScopeSchema,
} from './enums';

export const driverZoneLegalUpdateSubscriptionSchema = z.object({
    uuid: z.uuid(),
    name: z.string(),
    city: z.string(),
    licenseCategory: z.string(),
    legalScope: z.union([driverZoneLegalUpdateScopeSchema, z.literal('')]),
    legalImpactLevel: z.union([
        driverZoneLegalImpactLevelSchema,
        z.literal(''),
    ]),
    importantOnly: z.boolean(),
    isActive: z.boolean(),
    lastNotifiedAt: dateTimeSchema.nullable(),
    createdAt: dateTimeSchema,
    updatedAt: dateTimeSchema,
});

export const driverZoneLegalUpdateSubscriptionsResponseSchema = z.object({
    items: z.array(driverZoneLegalUpdateSubscriptionSchema),
});

export type DriverZoneLegalUpdateSubscription = z.infer<
    typeof driverZoneLegalUpdateSubscriptionSchema
>;
export type DriverZoneLegalUpdateSubscriptionsResponse = z.infer<
    typeof driverZoneLegalUpdateSubscriptionsResponseSchema
>;
