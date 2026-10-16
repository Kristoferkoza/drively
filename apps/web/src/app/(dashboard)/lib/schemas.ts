import { z } from 'zod';

import { createRawSchema } from '@/lib/schemas/transforms';
import { dataScopeSchema } from '@/lib/work-permissions/schemas';

const dashboardNavSchoolSchema = z.object({
    uuid: z.uuid(),
    slug: z.string(),
    name: z.string(),
    // The school switcher labels every entry with that membership's reach.
    // Carried here so a panel route reads the list once: before this, the
    // switcher fetched the full membership list for this one field.
    dataScope: dataScopeSchema,
});

const dashboardNavStateSchema = z.object({
    hideLearningSection: z.boolean(),
    unreadNotificationsCount: z.number().int().min(0),
    schools: z.array(dashboardNavSchoolSchema),
    hasEnrollments: z.boolean(),
    /** The home screen omits the theory block entirely rather than showing a card reading zero. */
    hasTheoryActivity: z.boolean(),
    /** Whether this account runs payment operations (backend: IsPaymentAdmin). */
    isPaymentAdmin: z.boolean(),
});

export const rawDashboardNavStateSchema = createRawSchema(
    dashboardNavStateSchema,
);

export type DashboardNavState = z.infer<typeof dashboardNavStateSchema>;
