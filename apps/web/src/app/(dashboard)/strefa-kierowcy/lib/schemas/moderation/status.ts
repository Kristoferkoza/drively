import { z } from 'zod';

export const driverZoneModerationStatusSchema = z.enum([
    'PENDING',
    'CHANGES_REQUESTED',
    'PUBLISHED',
    'REJECTED',
    'ARCHIVED',
]);
