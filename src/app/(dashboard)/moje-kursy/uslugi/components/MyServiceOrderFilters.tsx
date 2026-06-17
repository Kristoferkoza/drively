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
    myServiceOrderFulfillmentStatusOptions,
    myServiceOrderFulfillmentTypeOptions,
    myServiceOrderServiceTypeOptions,
    myServiceOrderStatusOptions,
} from '../../lib/service-orders';

interface MyServiceOrderFiltersProps {
    startTransition: TransitionStartFunction;
}

export const MyServiceOrderFilters = ({
    startTransition,
}: MyServiceOrderFiltersProps) => {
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
            searchId="my-service-order-search"
            searchLabel="Szukaj usługi lub szkoły"
            searchPlaceholder="Szukaj usługi, szkoły albo opisu..."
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
                        options={myServiceOrderStatusOptions}
                        value={filters.status}
                        onValueChange={setPaymentStatus}
                        containerClassName="w-full"
                    />
                    <SingleSelect
                        label="Sposób realizacji"
                        placeholder="Sposób realizacji"
                        options={myServiceOrderFulfillmentTypeOptions}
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
                options={myServiceOrderFulfillmentStatusOptions}
                value={filters.realizacja}
                onValueChange={setFulfillmentStatus}
                containerClassName="w-full min-w-0 sm:flex-1"
                triggerClassName="min-w-0 overflow-hidden"
            />
            <SingleSelect
                label="Typ usługi"
                placeholder="Typ usługi"
                showLabel={false}
                options={myServiceOrderServiceTypeOptions}
                value={filters.typ}
                onValueChange={setServiceType}
                containerClassName="w-full min-w-0 sm:flex-1"
                triggerClassName="min-w-0 overflow-hidden"
            />
        </EntitySearchFilters>
    );
};
