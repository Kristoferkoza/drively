import { z } from 'zod';

export const driverZoneReminderTypeSchema = z.enum([
    'OC_INSURANCE',
    'TECHNICAL_INSPECTION',
    'TIRE_CHANGE',
    'MEDICAL_EXAM',
    'LICENSE_EXPIRY',
    'OTHER',
]);

export type DriverZoneReminderType = z.infer<
    typeof driverZoneReminderTypeSchema
>;
