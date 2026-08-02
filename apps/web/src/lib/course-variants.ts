import type { SelectOption } from '@/components/select';

export const COURSE_VARIANT_TYPES = [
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

export const getCourseVariantTypeLabel = (type: string): string => {
    switch (type) {
        case 'STANDARD':
            return 'Standardowy';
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

/**
 * The variants a school can sell, and equally the variants a learner can filter
 * by. The search filter used to keep its own byte-identical copy of the list,
 * which could only ever drift into offering a filter for a variant nobody sells.
 */
export const COURSE_VARIANT_TYPE_OPTIONS: SelectOption[] =
    COURSE_VARIANT_TYPES.map((value) => ({
        value,
        label: getCourseVariantTypeLabel(value),
    }));
