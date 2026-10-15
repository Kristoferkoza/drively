'use client';

import type { TransitionStartFunction } from 'react';

import { debounce, parseAsString, useQueryStates } from 'nuqs';

import { EntitySearchFilters } from '@/components/entity/filters';
import { SingleSelect } from '@/components/select';

import { vehicleStatusOptions } from '@/lib/status/vehicles';

interface VehicleListFiltersProps {
    startTransition: TransitionStartFunction;
}

export const VehicleListFilters = ({
    startTransition,
}: VehicleListFiltersProps) => {
    const [{ szukaj, status }, setFilters] = useQueryStates(
        {
            szukaj: parseAsString.withDefault(''),
            status: parseAsString.withDefault(''),
        },
        { shallow: false, startTransition, limitUrlUpdates: debounce(200) },
    );

    return (
        <EntitySearchFilters
            card={false}
            searchId="vehicle-search"
            searchLabel="Szukaj pojazdu"
            searchPlaceholder="Numer rejestracyjny, marka lub model"
            searchValue={szukaj}
            onSearchChange={(value) =>
                void setFilters({ szukaj: value || null })
            }
            onSearchClear={() => void setFilters({ szukaj: null })}
        >
            <SingleSelect
                label="Status pojazdu"
                placeholder="Każdy status"
                showLabel={false}
                options={vehicleStatusOptions}
                value={status}
                onValueChange={(value) =>
                    void setFilters({ status: value || null })
                }
                containerClassName="flex-1 sm:w-48 sm:flex-none"
            />
        </EntitySearchFilters>
    );
};
