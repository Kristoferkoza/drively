import type { DashboardNavState } from './schemas';

export const mockLearnerNavState: DashboardNavState = {
    hideLearningSection: false,
    unreadNotificationsCount: 3,
    hasEnrollments: false,

    schools: [],
};

export const mockWorkerNavState: DashboardNavState = {
    hideLearningSection: false,
    unreadNotificationsCount: 2,
    hasEnrollments: true,

    schools: [
        {
            uuid: '2a8b4a2a-1c5a-4b1b-9f61-1c9b0f7d2f10',
            name: 'OSK AutoStart',
        },
        {
            uuid: '7fd7b28b-9c8b-4b1f-9c0a-5f2c7f5e9b31',
            name: 'OSK V-Max',
        },
    ],
};
