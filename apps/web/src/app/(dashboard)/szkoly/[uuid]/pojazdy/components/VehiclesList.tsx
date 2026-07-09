import { Car } from 'lucide-react';

import { EntityListEmptyState } from '@/components/entity';
import { StaticTable } from '@/components/static-table';

import type { LicenseCategory } from '@/lib/category';

import type { SchoolVehicle } from '../lib/schemas';
import { VehicleDialog } from './VehicleDialog';
import { getVehicleColumns } from './columns';

interface VehiclesListProps {
    schoolUuid: string;
    vehicles: SchoolVehicle[];
    canManageVehicles: boolean;
    categories: LicenseCategory[];
}

export const VehiclesList = ({
    schoolUuid,
    vehicles,
    canManageVehicles,
    categories,
}: VehiclesListProps) => {
    if (vehicles.length === 0) {
        return (
            <EntityListEmptyState
                icon={Car}
                title="Brak pojazdów"
                description="Dodaj pojazdy szkoły, aby można było wybierać je przy planowaniu jazd i kontrolować konflikty terminów."
                action={
                    canManageVehicles ? (
                        <VehicleDialog
                            schoolUuid={schoolUuid}
                            triggerLabel="Dodaj pierwszy pojazd"
                            categories={categories}
                        />
                    ) : null
                }
            />
        );
    }

    return (
        <StaticTable
            data={vehicles}
            columns={getVehicleColumns({
                schoolUuid,
                canManageVehicles,
                categories,
            })}
            getRowKey={(vehicle) => vehicle.uuid}
        />
    );
};
