'use client';

import type { TransitionStartFunction } from 'react';

import { debounce, parseAsIndex, parseAsString, useQueryStates } from 'nuqs';

import {
    EntitySearchFilters,
    createClearFiltersHandler,
    createFilterValueSetter,
} from '@/components/entity/filters';
import { SingleSelect } from '@/components/select';

import {
    serviceOrderFulfillmentStatusOptions,
    serviceOrderFulfillmentTypeOptions,
    serviceOrderServiceTypeOptions,
    serviceOrderStatusOptions,
} from '@/lib/school-services/service-orders';

/**
 * Filters for a list of service orders.
 *
 * The student's own orders and the school's order list ask the same four
 * questions of the same model, so they share the controls and differ only in
 * whose name the search box invites: a student searches for a service, a school
 * searches for a client.
 */
interface ServiceOrderFiltersProps {
    startTransition: TransitionStartFunction;
    searchId: string;
    searchLabel: string;
    searchPlaceholder: string;
}

export const ServiceOrderFilters = ({
    startTransition,
    searchId,
    searchLabel,
    searchPlaceholder,
}: ServiceOrderFiltersProps) => {
    const [filters, setFilters] = useQueryStates(
        {
            szukaj: parseAsString.withDefault(''),
            status: parseAsString.withDefault(''),
            realizacja: parseAsString.withDefault(''),
            typ: parseAsString.withDefault(''),
            sposob: parseAsString.withDefault(''),
            strona: parseAsIndex.withDefault(0),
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

    const clearSheetFilters = createClearFiltersHandler(setFilters, {
        status: '',
        sposob: '',
    });

    return (
        <EntitySearchFilters
            searchId={searchId}
            searchLabel={searchLabel}
            searchPlaceholder={searchPlaceholder}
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
                        options={serviceOrderStatusOptions}
                        value={filters.status}
                        onValueChange={setPaymentStatus}
                        containerClassName="w-full"
                    />
                    <SingleSelect
                        label="Sposób realizacji"
                        placeholder="Sposób realizacji"
                        options={serviceOrderFulfillmentTypeOptions}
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
                options={serviceOrderFulfillmentStatusOptions}
                value={filters.realizacja}
                onValueChange={setFulfillmentStatus}
                containerClassName="w-full min-w-0 sm:flex-1"
                triggerClassName="min-w-0 overflow-hidden"
            />
            <SingleSelect
                label="Typ usługi"
                placeholder="Typ usługi"
                showLabel={false}
                options={serviceOrderServiceTypeOptions}
                value={filters.typ}
                onValueChange={setServiceType}
                containerClassName="w-full min-w-0 sm:flex-1"
                triggerClassName="min-w-0 overflow-hidden"
            />
        </EntitySearchFilters>
    );
};
