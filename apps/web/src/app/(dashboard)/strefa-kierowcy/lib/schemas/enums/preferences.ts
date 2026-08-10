import { z } from 'zod';

export const driverZonePreferenceTopicSchema = z.enum([
    'EDUCATIONAL_MATERIALS',
    'LEGAL_UPDATES',
    'EXAM_PREPARATION',
    'FORMALITIES',
    'AFTER_PASSING',
    'DRIVER_CAREER',
]);
