import { z } from 'zod';

import { licenseCategoryCodeSchema } from '@/lib/category';
import { createRawSchema, dateTimeSchema } from '@/lib/schemas/transforms';

export const drivingHourBalanceStatusSchema = z.enum([
    'active',
    'used_up',
    'cancelled',
]);

export const drivingHourBalanceSchema = z.object({
    uuid: z.uuid(),
    schoolUuid: z.uuid(),
    schoolName: z.string().min(1),
    serviceUuid: z.uuid(),
    serviceName: z.string().min(1),
    serviceOrderUuid: z.uuid(),
    category: licenseCategoryCodeSchema.nullable(),
    status: drivingHourBalanceStatusSchema,
    purchasedUnits: z.number().int().min(0),
    usedUnits: z.number().int().min(0),
    scheduledUnits: z.number().int().min(0),
    availableUnits: z.number().int().min(0),
    unitLabel: z.string().min(1),
    expiresAt: dateTimeSchema.nullable(),
    createdAt: dateTimeSchema,
});

export const drivingHourBalancesSchema = z.array(drivingHourBalanceSchema);
export const rawDrivingHourBalancesSchema = createRawSchema(
    drivingHourBalancesSchema,
);

export type DrivingHourBalanceStatus = z.infer<
    typeof drivingHourBalanceStatusSchema
>;
export type DrivingHourBalance = z.infer<typeof drivingHourBalanceSchema>;
