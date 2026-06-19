import { schoolRoutes } from '@/lib/routes';

export const getAnnouncementPaths = (schoolUuid: string) => [
    schoolRoutes.dashboard.format({ schoolUuid }),
    schoolRoutes.announcements.format({ schoolUuid }),
];
