import type { BadgeVariant } from '@/components/ui/badge';

import { safeGet } from '@/utils/safe-get';

import type { StatusPresentation } from './presentation';

export type VehicleStatus = 'ACTIVE' | 'SERVICE' | 'RETIRED';

const VEHICLE_STATUS: Record<VehicleStatus, StatusPresentation> = {
    ACTIVE: { label: 'Aktywny', variant: 'success' },
    SERVICE: { label: 'Serwis', variant: 'warning' },
    RETIRED: { label: 'Wycofany', variant: 'destructive' },
};

export const vehicleStatusOptions = Object.entries(VEHICLE_STATUS).map(
    ([value, { label }]) => ({ value, label }),
);

export const getVehicleStatusLabel = (status: VehicleStatus): string =>
    safeGet(VEHICLE_STATUS, status)?.label ?? status;

export const getVehicleStatusVariant = (status: VehicleStatus): BadgeVariant =>
    safeGet(VEHICLE_STATUS, status)?.variant ?? 'default';
