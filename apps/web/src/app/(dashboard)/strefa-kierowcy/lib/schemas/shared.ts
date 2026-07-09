import { z } from 'zod';

export const driverZoneFilterOptionSchema = z.object({
    value: z.string(),
    label: z.string(),
});

export type DriverZoneFilterOption = z.infer<
    typeof driverZoneFilterOptionSchema
>;
