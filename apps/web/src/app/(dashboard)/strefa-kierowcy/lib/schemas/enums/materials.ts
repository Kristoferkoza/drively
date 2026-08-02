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

export const driverZoneCommercialLabelSchema = z.enum([
    'PARTNER_MATERIAL',
    'EXTERNAL_OFFER',
    'PROMOTED',
]);
