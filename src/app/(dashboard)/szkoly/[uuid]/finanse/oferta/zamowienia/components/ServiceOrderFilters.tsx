'use client';

import type { TransitionStartFunction } from 'react';

import { debounce, parseAsIndex, parseAsString, useQueryStates } from 'nuqs';

import {
    EntitySearchFilters,
    createFilterValueSetter,
    setFiltersWithPageReset,
} from '@/components/entity/filters';
import { SingleSelect } from '@/components/select';

import {
    schoolServiceOrderFulfillmentStatusOptions,
    schoolServiceOrderFulfillmentTypeOptions,
    schoolServiceOrderServiceTypeOptions,
    schoolServiceOrderStatusOptions,
} from '../lib/constants';

interface ServiceOrderFiltersProps {
    startTransition: TransitionStartFunction;
}

export const ServiceOrderFilters = ({
    startTransition,
}: ServiceOrderFiltersProps) => {
    const [filters, setFilters] = useQueryStates(
        {
            szukaj: parseAsString.withDefault(''),
            status: parseAsString.withDefault(''),
            realizacja: parseAsString.withDefault(''),
            typ: parseAsString.withDefault(''),
            sposob: parseAsString.withDefault(''),
            page: parseAsIndex.withDefault(0),
        },
        {
            shallow: false,
            limitUrlUpdates: debounce(200),
            startTransition,
        },
    );

    const setSearch = createFilterValueSetter(setFilters, 'szukaj');
    const setPaymentStatus = createFilterValueSetter(setFilters, 'status');
    const setFulfillmentStatus = createFilterValueSetter(
        setFilters,
        'realizacja',
    );
    const setServiceType = createFilterValueSetter(setFilters, 'typ');
    const setFulfillmentType = createFilterValueSetter(setFilters, 'sposob');

    const activeFiltersCount = [filters.status, filters.sposob].filter(
        Boolean,
    ).length;

    const clearSheetFilters = () => {
        setFiltersWithPageReset(setFilters, {
            status: '',
            sposob: '',
        });
    };

    return (
        <EntitySearchFilters
            searchId="service-order-search"
            searchLabel="Szukaj klienta lub usługi"
            searchPlaceholder="Szukaj klienta, maila albo usługi..."
            searchValue={filters.szukaj}
            onSearchChange={setSearch}
            onSearchClear={() => setSearch(null)}
            activeFiltersCount={activeFiltersCount}
            onClearSheetFilters={clearSheetFilters}
            inlineControlsClassName="flex-col items-stretch sm:flex-row sm:items-center"
            sheetFilters={
                <>
                    <SingleSelect
                        label="Status płatności"
                        placeholder="Status płatności"
                        options={schoolServiceOrderStatusOptions}
                        value={filters.status}
                        onValueChange={setPaymentStatus}
                        containerClassName="w-full"
                    />
                    <SingleSelect
                        label="Sposób realizacji"
                        placeholder="Sposób realizacji"
                        options={schoolServiceOrderFulfillmentTypeOptions}
                        value={filters.sposob}
                        onValueChange={setFulfillmentType}
                        containerClassName="w-full"
                    />
                </>
            }
        >
            <SingleSelect
                label="Status realizacji"
                placeholder="Realizacja"
                showLabel={false}
                options={schoolServiceOrderFulfillmentStatusOptions}
                value={filters.realizacja}
                onValueChange={setFulfillmentStatus}
                containerClassName="w-full min-w-0 sm:flex-1"
                triggerClassName="min-w-0 overflow-hidden"
            />
            <SingleSelect
                label="Typ usługi"
                placeholder="Typ usługi"
                showLabel={false}
                options={schoolServiceOrderServiceTypeOptions}
                value={filters.typ}
                onValueChange={setServiceType}
                containerClassName="w-full min-w-0 sm:flex-1"
                triggerClassName="min-w-0 overflow-hidden"
            />
        </EntitySearchFilters>
    );
};
