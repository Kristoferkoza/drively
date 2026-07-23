import { schoolRoutes } from '@/lib/routes';

export const getAvailabilityPaths = (schoolSlug: string) => [
    schoolRoutes.dashboard.format({ schoolSlug }),
    schoolRoutes.mySchedule.format({ schoolSlug }),
    schoolRoutes.schoolWorkingHours.format({ schoolSlug }),
];
