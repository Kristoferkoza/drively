import { Car } from 'lucide-react';

import { EmptyState } from '@/components/EmptyState';
import { StaticTable } from '@/components/static-table';

import type { LicenseCategory } from '@/lib/category';

import type { SchoolDetails } from '../../lib/schemas';
import { getVehiclesEmptyDescription } from '../../shared/lib/empty-states';
import type { SchoolVehicle } from '../lib/schemas';
import { VehicleDialog } from './VehicleDialog';
import { getVehicleColumns } from './columns';

interface VehiclesListProps {
    // Passed through to the create dialog in the empty state, which is
    // the other way an office adds its first vehicle.
    branchChoices: SchoolDetails['branchChoices'];
    schoolSlug: string;
    vehicles: SchoolVehicle[];
    canManageVehicles: boolean;
    categories: LicenseCategory[];
    openVehicleUuid: string | null;
}

export const VehiclesList = ({
    schoolSlug,
    vehicles,
    canManageVehicles,
    categories,
    branchChoices,
    openVehicleUuid,
}: VehiclesListProps) => {
    if (vehicles.length === 0) {
        return (
            <EmptyState
                variant="card"
                icon={Car}
                title="Brak pojazdów"
                description={getVehiclesEmptyDescription(canManageVehicles)}
                action={
                    canManageVehicles ? (
                        <VehicleDialog
                            schoolSlug={schoolSlug}
                            triggerLabel="Dodaj pierwszy pojazd"
                            categories={categories}
                            branchChoices={branchChoices}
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
                openVehicleUuid,
            })}
            getRowKey={(vehicle) => vehicle.uuid}
        />
    );
};
