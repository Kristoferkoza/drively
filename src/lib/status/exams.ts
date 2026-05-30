import type { BadgeVariant } from '@/components/ui/badge';

import type {
    CourseExamKind,
    CourseExamStatus,
    CourseExamType,
} from '@/lib/course-exams/schemas';

/**
 * Returns a user-facing label for a course exam kind.
 */
export const getCourseExamKindLabel = (kind: CourseExamKind): string => {
    switch (kind) {
        case 'INTERNAL':
            return 'Wewnętrzny';
        case 'STATE':
            return 'WORD';
        default:
            return kind;
    }
};

/**
 * Returns a user-facing label for a course exam type.
 */
export const getCourseExamTypeLabel = (type: CourseExamType): string => {
    switch (type) {
        case 'THEORY':
            return 'Teoretyczny';
        case 'PRACTICAL':
            return 'Praktyczny';
        default:
            return type;
    }
};

/**
 * Returns a user-facing label for a course exam status.
 */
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
        default:
            return status;
    }
};

/**
 * Returns a badge variant for a course exam status.
 */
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
        default:
            return 'secondary';
    }
};
