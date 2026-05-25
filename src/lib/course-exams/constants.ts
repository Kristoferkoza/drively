import type { BadgeVariant } from '@/components/ui/badge';

import type {
    CourseExamKind,
    CourseExamStatus,
    CourseExamType,
} from './schemas';

interface Option<T extends string> {
    value: T;
    label: string;
}

export const courseExamKindOptions: Option<CourseExamKind>[] = [
    { value: 'INTERNAL', label: 'Wewnętrzny' },
    { value: 'STATE', label: 'WORD' },
];

export const courseExamTypeOptions: Option<CourseExamType>[] = [
    { value: 'THEORY', label: 'Teoretyczny' },
    { value: 'PRACTICAL', label: 'Praktyczny' },
];

export const courseExamStatusOptions: Option<CourseExamStatus>[] = [
    { value: 'SCHEDULED', label: 'Zaplanowany' },
    { value: 'PASSED', label: 'Zdany' },
    { value: 'FAILED', label: 'Niezdany' },
    { value: 'CANCELLED', label: 'Odwołany' },
];

export const getCourseExamKindLabel = (kind: CourseExamKind): string => {
    switch (kind) {
        case 'INTERNAL':
            return 'Wewnętrzny';
        case 'STATE':
            return 'WORD';
    }

    return kind;
};

export const getCourseExamTypeLabel = (type: CourseExamType): string => {
    switch (type) {
        case 'THEORY':
            return 'Teoretyczny';
        case 'PRACTICAL':
            return 'Praktyczny';
    }

    return type;
};

export const getCourseExamStatusLabel = (status: CourseExamStatus): string => {
    switch (status) {
        case 'SCHEDULED':
            return 'Zaplanowany';
        case 'PASSED':
            return 'Zdany';
        case 'FAILED':
            return 'Niezdany';
        case 'CANCELLED':
            return 'Odwołany';
    }

    return status;
};

export const getCourseExamStatusVariant = (
    status: CourseExamStatus,
): BadgeVariant => {
    switch (status) {
        case 'SCHEDULED':
            return 'pending';
        case 'PASSED':
            return 'success';
        case 'FAILED':
            return 'destructive';
        case 'CANCELLED':
            return 'secondary';
    }

    return 'secondary';
};
