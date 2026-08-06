import { Badge } from '@/components/ui/badge';

import {
    getVehicleStatusLabel,
    getVehicleStatusVariant,
} from '@/lib/status/vehicles';

import type { VehicleStatus } from '../lib/schemas';

export const VehicleStatusBadge = ({ status }: { status: VehicleStatus }) => (
    <Badge variant={getVehicleStatusVariant(status)}>
        {getVehicleStatusLabel(status)}
    </Badge>
);
