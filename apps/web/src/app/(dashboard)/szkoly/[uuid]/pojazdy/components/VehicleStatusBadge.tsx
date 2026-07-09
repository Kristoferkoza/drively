import { StatusBadge } from '@/components/entity';

import {
    getVehicleStatusLabel,
    getVehicleStatusVariant,
} from '@/lib/status/vehicles';

import type { VehicleStatus } from '../lib/schemas';

export const VehicleStatusBadge = ({ status }: { status: VehicleStatus }) => (
    <StatusBadge
        label={getVehicleStatusLabel(status)}
        variant={getVehicleStatusVariant(status)}
    />
);
