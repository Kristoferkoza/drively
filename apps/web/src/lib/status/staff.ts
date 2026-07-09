import type { BadgeVariant } from '@/components/ui/badge';

export type StaffStatus = 'ACTIVE' | 'INACTIVE';
export type StaffStatusFilter = 'active' | 'inactive';

/**
 * Returns a user-facing label for a school staff member status.
 */
export const getStaffStatusLabel = (status: StaffStatus): string => {
    switch (status) {
        case 'ACTIVE':
            return 'Aktywny';
        case 'INACTIVE':
            return 'Nieaktywny';
        default:
            return status;
    }
};

/**
 * Returns a plural label for staff status filters.
 */
export const getStaffStatusFilterLabel = (
    status: StaffStatusFilter,
): string => {
    switch (status) {
        case 'active':
            return 'Aktywni';
        case 'inactive':
            return 'Nieaktywni';
        default:
            return status;
    }
};

/**
 * Returns a badge variant for a school staff member status.
 */
export const getStaffStatusVariant = (status: StaffStatus): BadgeVariant => {
    switch (status) {
        case 'ACTIVE':
            return 'success';
        case 'INACTIVE':
            return 'secondary';
        default:
            return 'secondary';
    }
};
