import { z } from 'zod';

import { createRawSchema } from '@/lib/schemas/transforms';

const dashboardNavSchoolSchema = z.object({
    uuid: z.uuid(),
    slug: z.string(),
    name: z.string(),
});

const dashboardNavStateSchema = z.object({
    hideLearningSection: z.boolean(),
    unreadNotificationsCount: z.number().int().min(0),
    schools: z.array(dashboardNavSchoolSchema),
    hasEnrollments: z.boolean(),
    /** The home screen omits the theory block entirely rather than showing a card reading zero. */
    hasTheoryActivity: z.boolean(),
});

export const rawDashboardNavStateSchema = createRawSchema(
    dashboardNavStateSchema,
);

export type DashboardNavState = z.infer<typeof dashboardNavStateSchema>;
