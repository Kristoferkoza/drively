import type { BadgeVariant } from '@/components/ui/badge';

import type { CourseDocumentStatus } from '@/lib/course-readiness/schemas';

/**
 * Returns a user-facing label for a course document status.
 */
export const getDocumentStatusLabel = (
    status: CourseDocumentStatus,
): string => {
    switch (status) {
        case 'MISSING':
            return 'Brak';
        case 'RECEIVED':
            return 'Otrzymany';
        case 'PENDING':
            return 'Do weryfikacji';
        case 'NEEDS_CORRECTION':
        case 'REJECTED':
            return 'Do poprawy';
        case 'ACCEPTED':
            return 'Zaakceptowany';
        default:
            return status;
    }
};

/**
 * Returns a user-facing label for document status options.
 */
export const getDocumentStatusOptionLabel = (
    status: CourseDocumentStatus,
): string => {
    switch (status) {
        case 'REJECTED':
            return 'Odrzucony';
        default:
            return getDocumentStatusLabel(status);
    }
};

/**
 * Returns a badge variant for a course document status.
 */
export const getDocumentStatusVariant = (
    status: CourseDocumentStatus,
): BadgeVariant => {
    switch (status) {
        case 'MISSING':
            return 'warning';
        case 'RECEIVED':
        case 'PENDING':
            return 'pending';
        case 'NEEDS_CORRECTION':
        case 'REJECTED':
            return 'destructive';
        case 'ACCEPTED':
            return 'success';
        default:
            return 'secondary';
    }
};
