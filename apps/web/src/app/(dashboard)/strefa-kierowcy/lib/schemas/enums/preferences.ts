import { z } from 'zod';

export const driverZonePreferenceTopicSchema = z.enum([
    'EDUCATIONAL_MATERIALS',
    'LEGAL_UPDATES',
    'JOB_OFFERS',
    'EXAM_PREPARATION',
    'FORMALITIES',
    'AFTER_PASSING',
    'DRIVER_CAREER',
]);

export type DriverZonePreferenceTopic = z.infer<
    typeof driverZonePreferenceTopicSchema
>;
