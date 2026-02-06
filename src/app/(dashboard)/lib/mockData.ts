import type { DashboardNavState } from './schemas';

export const mockLearnerNavState: DashboardNavState = {
    user: {
        isPlatformAdmin: false,
    },

    uiPrefs: {
        hideLearningSection: false,
        activeSchoolId: null,
    },

    unreadNotificationsCount: 3,

    global: {
        canBrowseEducationOffer: true,
        canPublishEducationOffer: false,
    },

    schools: {
        count: 0,
        activeSchoolId: null,
        items: [],
    },
};

export const mockWorkerNavState: DashboardNavState = {
    user: {
        isPlatformAdmin: false,
    },

    uiPrefs: {
        hideLearningSection: true, // worker UX
        activeSchoolId: 10,
    },

    unreadNotificationsCount: 0,

    global: {
        canBrowseEducationOffer: true,
        canPublishEducationOffer: false,
    },

    schools: {
        count: 2,
        activeSchoolId: 10,
        items: [
            {
                id: 10,
                name: 'OSK Alfa',
                joinCode: 'AAA87SHKN3',
                canViewJoinCode: true,
                permissions: {
                    canViewSchoolDashboard: true,
                    canManageSchoolSettings: true,
                    canManageMemberships: true,
                    canManageEnrollments: true,
                    canManageSchedule: true,
                    canTeach: false,
                    canViewFinances: true,
                },
            },
            {
                id: 22,
                name: 'OSK Beta',
                permissions: {
                    canViewSchoolDashboard: true,
                    canManageSchoolSettings: false,
                    canManageMemberships: false,
                    canManageEnrollments: true,
                    canManageSchedule: false,
                    canTeach: false,
                    canViewFinances: false,
                },
            },
        ],
    },
};

export const mockAdminNavState: DashboardNavState = {
    ...mockWorkerNavState,
    user: {
        isPlatformAdmin: true,
    },
};
