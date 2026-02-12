import type { DashboardNavState } from './schemas';

export const mockLearnerNavState: DashboardNavState = {
    hideLearningSection: false,
    unreadNotificationsCount: 3,
    hasEnrollments: false,

    schools: [],
};

export const mockWorkerNavState: DashboardNavState = {
    hideLearningSection: false,
    unreadNotificationsCount: 0,
    hasEnrollments: false,

    schools: [
        {
            id: 10,
            name: 'OSK Alfa',
        },
        {
            id: 22,
            name: 'OSK Beta',
        },
    ],
};
