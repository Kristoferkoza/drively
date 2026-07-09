import type { SelectOption } from '@/components/select';

export const COURSE_THEORY_MODES = ['ONLINE', 'ON_SITE', 'NONE'] as const;

export type CourseTheoryMode = (typeof COURSE_THEORY_MODES)[number];

export const getCourseTheoryModeLabel = (mode: string): string => {
    switch (mode) {
        case 'ONLINE':
            return 'Teoria zdalna';
        case 'ON_SITE':
            return 'Teoria stacjonarna';
        case 'NONE':
            return 'Brak teorii';
        default:
            return mode;
    }
};

export const COURSE_THEORY_MODE_OPTIONS: SelectOption[] =
    COURSE_THEORY_MODES.map((value) => ({
        value,
        label: getCourseTheoryModeLabel(value),
    }));
