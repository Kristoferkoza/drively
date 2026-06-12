import { z } from 'zod';

export const driverZoneMaterialTypeSchema = z.enum([
    'VIDEO',
    'PDF',
    'ARTICLE',
    'ONLINE_COURSE',
    'CHECKLIST',
    'EBOOK',
    'EXAM_ROUTE',
    'EXERCISES',
]);

export const driverZoneLearningCategorySchema = z.enum([
    'THEORY',
    'MANEUVERING_AREA',
    'PARKING',
    'INTERSECTIONS',
    'ROUNDABOUTS',
    'CITY_DRIVING',
    'FIRST_AID',
    'ROAD_SIGNS',
    'EXAM_STRESS',
    'PRACTICAL_EXAM',
    'THEORY_EXAM',
]);

export const driverZoneCourseStageSchema = z.enum([
    'BEFORE_COURSE',
    'THEORY_IN_PROGRESS',
    'FIRST_DRIVES',
    'BEFORE_INTERNAL_EXAM',
    'BEFORE_STATE_EXAM',
    'AFTER_FAILED_EXAM',
    'AFTER_PASSED_EXAM',
]);

export const driverZoneMaterialPriceTypeSchema = z.enum([
    'FREE',
    'PAID',
    'FREEMIUM',
]);

export const driverZoneMaterialDifficultyLevelSchema = z.enum([
    'BASIC',
    'INTERMEDIATE',
    'ADVANCED',
]);

export const driverZoneMaterialDurationRangeSchema = z.enum([
    'UP_TO_15',
    'FROM_15_TO_30',
    'FROM_30_TO_60',
    'FROM_60',
]);

export const driverZoneCommercialLabelSchema = z.enum([
    'PARTNER_MATERIAL',
    'EXTERNAL_OFFER',
    'PROMOTED',
]);

export const driverZoneAuthorVerificationStatusSchema = z.enum([
    'VERIFIED_INSTRUCTOR',
    'VERIFIED_SCHOOL',
    'DRIVELY_PARTNER',
]);

export type DriverZoneMaterialType = z.infer<
    typeof driverZoneMaterialTypeSchema
>;
export type DriverZoneLearningCategory = z.infer<
    typeof driverZoneLearningCategorySchema
>;
export type DriverZoneCourseStage = z.infer<typeof driverZoneCourseStageSchema>;
export type DriverZoneMaterialPriceType = z.infer<
    typeof driverZoneMaterialPriceTypeSchema
>;
export type DriverZoneMaterialDifficultyLevel = z.infer<
    typeof driverZoneMaterialDifficultyLevelSchema
>;
export type DriverZoneMaterialDurationRange = z.infer<
    typeof driverZoneMaterialDurationRangeSchema
>;
export type DriverZoneCommercialLabel = z.infer<
    typeof driverZoneCommercialLabelSchema
>;
export type DriverZoneAuthorVerificationStatus = z.infer<
    typeof driverZoneAuthorVerificationStatusSchema
>;
