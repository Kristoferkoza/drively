import { z } from 'zod';

import { createRawSchema } from '@/lib/schemas/transforms';

const dashboardNavSchoolSchema = z.object({
    uuid: z.uuid(),
    slug: z.string(),
    name: z.string(),
});

/**
 * Minimal state for rendering sidebar + bottom nav.
 * Flat fields are preferred for easy consumption in UI.
 */
const dashboardNavStateSchema = z.object({
    hideLearningSection: z.boolean(),
    unreadNotificationsCount: z.number().int().min(0),
    schools: z.array(dashboardNavSchoolSchema),
    hasEnrollments: z.boolean(),
    /**
     * Whether the user has ever opened theory. The home screen leaves the
     * theory block out entirely for somebody who has not, rather than showing
     * them a progress card reading zero.
     */
    hasTheoryActivity: z.boolean(),
});

export const rawDashboardNavStateSchema = createRawSchema(
    dashboardNavStateSchema,
);

export type DashboardNavState = z.infer<typeof dashboardNavStateSchema>;
