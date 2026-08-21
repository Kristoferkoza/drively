import { z } from 'zod';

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

export const courseVariantSchema = z.object({
    uuid: z.uuid(),
    variantType: z.enum(COURSE_VARIANT_TYPES),
    name: z.string(),
    description: z.string().optional().default(''),
    price: z.number().int().nonnegative(),
    theoryHours: z.number().int().nonnegative(),
    practiceHours: z.number().int().nonnegative(),
    isDefault: z.boolean().optional().default(false),
    acceptsEnrollments: z.boolean().optional().default(true),
});
