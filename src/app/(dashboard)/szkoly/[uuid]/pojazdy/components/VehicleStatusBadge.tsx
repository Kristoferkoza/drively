import { StatusBadge } from '@/components/entity';
import type { BadgeVariant } from '@/components/ui/badge';

import type { VehicleStatus } from '../lib/schemas';

interface VehicleStatusConfig {
    label: string;
    variant: BadgeVariant;
}

const getVehicleStatusConfig = (status: VehicleStatus): VehicleStatusConfig => {
    switch (status) {
        case 'ACTIVE':
            return { label: 'Aktywny', variant: 'success' };
        case 'SERVICE':
            return { label: 'Serwis', variant: 'warning' };
        case 'RETIRED':
            return { label: 'Wycofany', variant: 'destructive' };
    }
};

export const VehicleStatusBadge = ({ status }: { status: VehicleStatus }) => {
    const config = getVehicleStatusConfig(status);

    return <StatusBadge label={config.label} variant={config.variant} />;
};
