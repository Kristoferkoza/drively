import type { DashboardNavState } from './schemas';

export const mockLearnerNavState: DashboardNavState = {
    hideLearningSection: false,
    unreadNotificationsCount: 3,

    schools: [],
};

export const mockWorkerNavState: DashboardNavState = {
    hideLearningSection: true,
    unreadNotificationsCount: 0,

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
