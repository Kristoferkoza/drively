import type { BadgeVariant } from '@/components/ui/badge';

export type StudentStatus = 'ACTIVE' | 'SUSPENDED' | 'INACTIVE';

export const studentStatusValues = [
    'ACTIVE',
    'SUSPENDED',
    'INACTIVE',
] as const satisfies StudentStatus[];

/**
 * Returns a user-facing label for a school student status.
 */
export const getStudentStatusLabel = (status: StudentStatus): string => {
    switch (status) {
        case 'ACTIVE':
            return 'Aktywny';
        case 'SUSPENDED':
            return 'Wstrzymany';
        case 'INACTIVE':
            return 'Zakończony';
        default:
            return status;
    }
};

/**
 * Returns a badge variant for a school student status.
 */
export const getStudentStatusVariant = (
    status: StudentStatus,
): BadgeVariant => {
    switch (status) {
        case 'ACTIVE':
            return 'success';
        case 'SUSPENDED':
            return 'warning';
        case 'INACTIVE':
            return 'default';
        default:
            return 'secondary';
    }
};
