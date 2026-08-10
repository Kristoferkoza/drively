import { z } from 'zod';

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
