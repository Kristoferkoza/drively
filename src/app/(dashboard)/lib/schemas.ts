import { z } from 'zod';

/**
 * Minimal permission flags for nav decisions.
 * Keep this set small and only add flags that affect navigation visibility.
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

    // Optional: return only if user is allowed to see it.
    joinCode: z.string().length(10).optional(),
    canViewJoinCode: z.boolean().optional(),

    permissions: schoolNavPermissionsSchema,
});

export type DashboardNavSchool = z.infer<typeof dashboardNavSchoolSchema>;

/**
 * Minimal state for rendering sidebar + bottom nav.
 * Flat fields are preferred for easy consumption in UI.
 */
export const dashboardNavStateSchema = z.object({
    isPlatformAdmin: z.boolean(),

    hideLearningSection: z.boolean(),
    activeSchoolId: z.number().int().nullable(),

    unreadNotificationsCount: z.number().int().min(0),

    schools: z.array(dashboardNavSchoolSchema),

    canBrowseEducationOffer: z.boolean(),
    canPublishEducationOffer: z.boolean(),
});

export type DashboardNavState = z.infer<typeof dashboardNavStateSchema>;
