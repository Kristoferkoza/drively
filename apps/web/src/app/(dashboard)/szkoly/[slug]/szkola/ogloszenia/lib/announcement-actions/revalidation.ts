import { schoolRoutes } from '@/lib/routes';

export const getAnnouncementPaths = (schoolSlug: string) => [
    schoolRoutes.dashboard.format({ schoolSlug }),
    schoolRoutes.announcements.format({ schoolSlug }),
];
