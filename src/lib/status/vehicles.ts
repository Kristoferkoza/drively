import type { BadgeVariant } from '@/components/ui/badge';

export type VehicleStatus = 'ACTIVE' | 'SERVICE' | 'RETIRED';

/**
 * Returns a user-facing label for a school vehicle status.
 */
export const getVehicleStatusLabel = (status: VehicleStatus): string => {
    switch (status) {
        case 'ACTIVE':
            return 'Aktywny';
        case 'SERVICE':
            return 'Serwis';
        case 'RETIRED':
            return 'Wycofany';
        default:
            return status;
    }
};

/**
 * Returns a badge variant for a school vehicle status.
 */
export const getVehicleStatusVariant = (
    status: VehicleStatus,
): BadgeVariant => {
    switch (status) {
        case 'ACTIVE':
            return 'success';
        case 'SERVICE':
            return 'warning';
        case 'RETIRED':
            return 'destructive';
        default:
            return 'secondary';
    }
};
