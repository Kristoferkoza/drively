import { Car } from 'lucide-react';

import { EmptyState } from '@/components/EmptyState';
import { StaticTable } from '@/components/static-table';

import type { LicenseCategory } from '@/lib/category';

import type { SchoolVehicle } from '../lib/schemas';
import { VehicleDialog } from './VehicleDialog';
import { getVehicleColumns } from './columns';

interface VehiclesListProps {
    schoolSlug: string;
    vehicles: SchoolVehicle[];
    canManageVehicles: boolean;
    categories: LicenseCategory[];
}

export const VehiclesList = ({
    schoolSlug,
    vehicles,
    canManageVehicles,
    categories,
}: VehiclesListProps) => {
    if (vehicles.length === 0) {
        return (
            <EmptyState
                variant="card"
                icon={Car}
                title="Brak pojazdów"
                description="Dodaj pojazdy szkoły, aby można było wybierać je przy planowaniu jazd i kontrolować konflikty terminów."
                action={
                    canManageVehicles ? (
                        <VehicleDialog
                            schoolSlug={schoolSlug}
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
                schoolSlug,
                canManageVehicles,
                categories,
            })}
            getRowKey={(vehicle) => vehicle.uuid}
        />
    );
};
