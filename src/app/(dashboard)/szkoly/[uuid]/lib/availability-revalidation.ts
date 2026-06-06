import { schoolRoutes } from '@/lib/routes';

export const getAvailabilityPaths = (schoolUuid: string) => [
    schoolRoutes.dashboard.format({ schoolUuid }),
    schoolRoutes.availability.format({ schoolUuid }),
    schoolRoutes.settingsAvailability.format({ schoolUuid }),
];
