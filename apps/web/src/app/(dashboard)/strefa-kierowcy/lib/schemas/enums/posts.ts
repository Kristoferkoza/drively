import { z } from 'zod';

export const driverZonePostKindSchema = z.enum([
    'EDUCATIONAL_MATERIAL',
    'LEGAL_UPDATE',
    'JOB_OFFER',
]);

export const driverZoneContentFreshnessStatusSchema = z.enum([
    'CURRENT',
    'NEEDS_REVIEW',
    'OUTDATED',
    'ARCHIVAL',
]);

export const driverZonePostSortSchema = z.enum([
    'NEWEST',
    'FEATURED',
    'HIGHEST_RATED',
    'POPULAR',
]);

export type DriverZonePostKind = z.infer<typeof driverZonePostKindSchema>;
export type DriverZoneContentFreshnessStatus = z.infer<
    typeof driverZoneContentFreshnessStatusSchema
>;
export type DriverZonePostSort = z.infer<typeof driverZonePostSortSchema>;
