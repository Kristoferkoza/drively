'use client';

import { useTransition } from 'react';

import { Car } from 'lucide-react';

import { EmptyState } from '@/components/EmptyState';
import { StaticTable } from '@/components/static-table';

import type { LicenseCategory } from '@/lib/category';

import type { SchoolDetails } from '../../lib/schemas';
import { getVehiclesEmptyDescription } from '../../shared/lib/empty-states';
import type { SchoolVehicle } from '../lib/schemas';
import { VehicleDialog } from './VehicleDialog';
import { VehicleListFilters } from './VehicleListFilters';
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
    /** Whether the search or the status filter narrowed `vehicles`. */
    filtered: boolean;
}

export const VehiclesList = ({
    schoolSlug,
    vehicles,
    canManageVehicles,
    categories,
    branchChoices,
    openVehicleUuid,
    filtered,
}: VehiclesListProps) => {
    const [pending, startTransition] = useTransition();

    // A school without a car gets the way to add one, not filters over nothing.
    if (vehicles.length === 0 && !filtered) {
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
        <div className="space-y-4">
            <VehicleListFilters startTransition={startTransition} />

            {vehicles.length === 0 ? (
                <EmptyState
                    variant="card"
                    icon={Car}
                    title="Brak pojazdów dla wybranych filtrów"
                    description="Zmień wyszukiwanie albo status, aby zobaczyć pozostałe pojazdy."
                />
            ) : (
                <StaticTable
                    data={vehicles}
                    columns={getVehicleColumns({
                        schoolSlug,
                        canManageVehicles,
                        categories,
                        openVehicleUuid,
                    })}
                    getRowKey={(vehicle) => vehicle.uuid}
                    disabled={pending}
                />
            )}
        </div>
    );
};
