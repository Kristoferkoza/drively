import { z } from 'zod';

import {
    driverZoneCourseStageSchema,
    driverZoneLearningCategorySchema,
    driverZonePreferenceTopicSchema,
} from './enums';

export const driverZoneUserPreferencesSchema = z.object({
    uuid: z.uuid(),
    city: z.string(),
    courseStage: z.union([driverZoneCourseStageSchema, z.literal('')]),
    licenseCategories: z.array(z.string()),
    topics: z.array(driverZonePreferenceTopicSchema),
    learningCategories: z.array(driverZoneLearningCategorySchema),
    notifyAboutRecommendations: z.boolean(),
    createdAt: z.string(),
    updatedAt: z.string(),
});

export type DriverZoneUserPreferences = z.infer<
    typeof driverZoneUserPreferencesSchema
>;
