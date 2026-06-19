import { schoolRoutes } from '@/lib/routes';

export const getAvailabilityPaths = (schoolUuid: string) => [
    schoolRoutes.dashboard.format({ schoolUuid }),
    schoolRoutes.mySchedule.format({ schoolUuid }),
    schoolRoutes.vacations.format({ schoolUuid }),
    schoolRoutes.extraAvailability.format({ schoolUuid }),
    schoolRoutes.schoolWorkingHours.format({ schoolUuid }),
];
