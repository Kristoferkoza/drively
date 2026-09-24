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

/** The search filter kept a byte-identical copy, which could only drift into a dead filter. */
export const COURSE_VARIANT_TYPE_OPTIONS: SelectOption[] =
    COURSE_VARIANT_TYPES.map((value) => ({
        value,
        label: getCourseVariantTypeLabel(value),
    }));

/** What names a variant everywhere it is read; each reader adds its own numbers. */
export const courseVariantIdentitySchema = z.object({
    uuid: z.uuid(),
    variantType: z.enum(COURSE_VARIANT_TYPES),
    name: z.string(),
    description: z.string().optional().default(''),
});

export const courseVariantSchema = courseVariantIdentitySchema.extend({
    price: z.number().int().nonnegative(),
    theoryHours: z.number().int().nonnegative(),
    practiceHours: z.number().int().nonnegative(),
    isDefault: z.boolean().optional().default(false),
    acceptsEnrollments: z.boolean().optional().default(true),
});
