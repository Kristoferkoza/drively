import { z } from 'zod';

export const driverZonePostKindSchema = z.enum([
    'EDUCATIONAL_MATERIAL',
    'LEGAL_UPDATE',
]);

export type DriverZonePostKind = z.infer<typeof driverZonePostKindSchema>;
