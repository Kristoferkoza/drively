import type { DashboardNavState } from './schemas';

export const mockLearnerNavState: DashboardNavState = {
    isPlatformAdmin: false,

    hideLearningSection: false,
    activeSchoolId: null,

    unreadNotificationsCount: 3,

    canBrowseEducationOffer: true,
    canPublishEducationOffer: false,

    schools: [],
};

export const mockWorkerNavState: DashboardNavState = {
    isPlatformAdmin: false,

    hideLearningSection: true,
    activeSchoolId: 10,

    unreadNotificationsCount: 0,

    canBrowseEducationOffer: true,
    canPublishEducationOffer: false,

    schools: [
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
};

export const mockAdminNavState: DashboardNavState = {
    ...mockWorkerNavState,
    isPlatformAdmin: true,
};
