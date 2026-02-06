import { z } from 'zod';

import { createRawSchema } from '@/lib/schemas/transforms';

const dashboardNavSchoolSchema = z.object({
    id: z.number().int(),
    name: z.string().min(1),
});

export type DashboardNavSchool = z.infer<typeof dashboardNavSchoolSchema>;

/**
 * Minimal state for rendering sidebar + bottom nav.
 * Flat fields are preferred for easy consumption in UI.
 */
const dashboardNavStateSchema = z.object({
    hideLearningSection: z.boolean(),
    unreadNotificationsCount: z.number().int().min(0),
    schools: z.array(dashboardNavSchoolSchema),
    hasEnrollments: z.boolean(),
});

export const rawDashboardNavStateSchema = createRawSchema(
    dashboardNavStateSchema,
);

export type DashboardNavState = z.infer<typeof dashboardNavStateSchema>;
