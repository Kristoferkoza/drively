import type { ReactNode } from 'react';

import type { SchoolVehicle } from '../lib/schemas';
import { getVehicleIdentityName } from '../lib/vehicle-name';
import { VehicleStatusBadge } from './VehicleStatusBadge';

export const VehicleCard = ({
    vehicle,
    children,
}: {
    vehicle: SchoolVehicle;
    children: ReactNode;
}) => (
    <div className="border-border rounded-none border p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
                <div className="font-bold wrap-break-word">
                    {getVehicleIdentityName(vehicle)}
                </div>
                <div className="text-muted-foreground text-xs">
                    {vehicle.registrationNumber
                        ? `kat. ${vehicle.licenseCategory}`
                        : `Brak numeru rej. · kat. ${vehicle.licenseCategory}`}
                </div>
            </div>
            <VehicleStatusBadge status={vehicle.status} />
        </div>
        {children}
    </div>
);
