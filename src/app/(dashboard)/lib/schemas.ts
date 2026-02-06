import { z } from 'zod';

/**
 * Minimal school permission flags needed to decide which school/work items to show.
 * Keep this small; add flags only when nav needs them.
 */
export const schoolNavPermissionsSchema = z.object({
    canViewSchoolDashboard: z.boolean(),
    canManageSchoolSettings: z.boolean(),
    canManageMemberships: z.boolean(),
    canManageEnrollments: z.boolean(),
    canManageSchedule: z.boolean(),
    canTeach: z.boolean(),
    canViewFinances: z.boolean(),
});

export type SchoolNavPermissions = z.infer<typeof schoolNavPermissionsSchema>;

export const dashboardNavSchoolSchema = z.object({
    id: z.number().int(),
    name: z.string().min(1),

    /**
     * Optional: Only return joinCode if the user is allowed to see it (e.g. canManageMemberships).
     */
    joinCode: z.string().length(10).optional(),
    canViewJoinCode: z.boolean().optional(),

    permissions: schoolNavPermissionsSchema,
});

export type DashboardNavSchool = z.infer<typeof dashboardNavSchoolSchema>;

/**
 * Minimal state for rendering sidebar + bottom navigation.
 * This is NOT a full "session/profile" payload.
 */
export const dashboardNavStateSchema = z.object({
    user: z.object({
        isPlatformAdmin: z.boolean(),
    }),

    uiPrefs: z.object({
        hideLearningSection: z.boolean(),
        activeSchoolId: z.number().int().nullable(),
    }),

    unreadNotificationsCount: z.number().int().min(0),

    schools: z.object({
        count: z.number().int().min(0),
        activeSchoolId: z.number().int().nullable(),
        items: z.array(dashboardNavSchoolSchema),
    }),

    /**
     * Neutral naming: "education offer" instead of "shop".
     * Used to show/hide publish-related nav items if needed.
     */
    global: z.object({
        canBrowseEducationOffer: z.boolean(),
        canPublishEducationOffer: z.boolean(),
    }),
});

export type DashboardNavState = z.infer<typeof dashboardNavStateSchema>;
