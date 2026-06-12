import { z } from 'zod';

export const driverZoneLegalUpdateScopeSchema = z.enum(['NATIONAL', 'LOCAL']);

export const driverZoneLegalImpactLevelSchema = z.enum([
    'INFORMATIONAL',
    'IMPORTANT_FOR_LEARNERS',
    'IMPORTANT_FOR_SCHOOLS',
    'IMPORTANT_FOR_INSTRUCTORS',
    'IMPORTANT_FOR_PROFESSIONAL_DRIVERS',
]);

export type DriverZoneLegalUpdateScope = z.infer<
    typeof driverZoneLegalUpdateScopeSchema
>;
export type DriverZoneLegalImpactLevel = z.infer<
    typeof driverZoneLegalImpactLevelSchema
>;
