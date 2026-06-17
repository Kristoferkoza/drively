import type { SelectOption } from '@/components/select';

export const COURSE_VARIANT_TYPES = [
    'STANDARD',
    'E_LEARNING',
    'WEEKEND',
    'MORNING',
    'AFTERNOON',
    'EVENING',
    'EXPRESS',
    'INDIVIDUAL',
    'EXTENDED',
    'AUTOMATIC',
    'LANGUAGE',
    'PRACTICE_ONLY',
] as const;

export const COURSE_VARIANT_FILTER_TYPES = [
    'STANDARD',
    'WEEKEND',
    'MORNING',
    'AFTERNOON',
    'EVENING',
    'EXPRESS',
    'INDIVIDUAL',
    'EXTENDED',
    'AUTOMATIC',
    'LANGUAGE',
    'PRACTICE_ONLY',
] as const;

export type CourseVariantType = (typeof COURSE_VARIANT_TYPES)[number];
export type CourseVariantFilterType =
    (typeof COURSE_VARIANT_FILTER_TYPES)[number];

export const getCourseVariantTypeLabel = (type: string): string => {
    switch (type) {
        case 'STANDARD':
            return 'Standardowy';
        case 'E_LEARNING':
            return 'E-learning';
        case 'WEEKEND':
            return 'Weekendowy';
        case 'MORNING':
            return 'Poranny';
        case 'AFTERNOON':
            return 'Popołudniowy';
        case 'EVENING':
            return 'Wieczorowy';
        case 'EXPRESS':
            return 'Przyspieszony';
        case 'INDIVIDUAL':
            return 'Indywidualny';
        case 'EXTENDED':
            return 'Rozszerzony';
        case 'AUTOMATIC':
            return 'Automat';
        case 'LANGUAGE':
            return 'Językowy';
        case 'PRACTICE_ONLY':
            return 'Tylko praktyka';
        default:
            return type;
    }
};

export const COURSE_VARIANT_TYPE_OPTIONS: SelectOption[] =
    COURSE_VARIANT_TYPES.map((value) => ({
        value,
        label: getCourseVariantTypeLabel(value),
    }));

export const COURSE_VARIANT_FILTER_OPTIONS: SelectOption[] =
    COURSE_VARIANT_FILTER_TYPES.map((value) => ({
        value,
        label: getCourseVariantTypeLabel(value),
    }));
