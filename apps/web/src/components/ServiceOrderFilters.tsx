'use client';

import type { ReactNode, TransitionStartFunction } from 'react';

import { debounce, parseAsIndex, useQueryStates } from 'nuqs';

import { DatePicker } from '@/components/date-picker';
import {
    EntitySearchFilters,
    FilterSheetField,
    createClearFiltersHandler,
    createFilterValueSetter,
    setDateRangeFilter,
} from '@/components/entity/filters';
import { SingleSelect } from '@/components/select';

import {
    serviceOrderFilterParsers,
    serviceOrderPeriodParsers,
} from '@/lib/school-services/searchParams';
import {
    serviceOrderFulfillmentTypeOptions,
    serviceOrderServiceTypeOptions,
} from '@/lib/school-services/service-orders';
import {
    serviceOrderFulfillmentStatusOptions,
    serviceOrderStatusOptions,
} from '@/lib/status/service-orders';

// Student orders and the school order list query the same model, so they share
// these controls and differ only in what the search box invites.
interface ServiceOrderFiltersProps {
    startTransition: TransitionStartFunction;
    searchId: string;
    searchLabel: string;
    searchPlaceholder: string;
    /** The purchase period, which only the school's list filters by. */
    withPeriod?: boolean;
    /** Leads the sheet, where a phone reaches the order its table headers set. */
    sortSelect?: ReactNode;
    /** False inside a section card, which already frames the list. */
    card?: boolean;
}

export const ServiceOrderFilters = ({
    startTransition,
    searchId,
    searchLabel,
    searchPlaceholder,
    withPeriod = false,
    sortSelect,
    card,
}: ServiceOrderFiltersProps) => {
    const [filters, setFilters] = useQueryStates(
        {
            ...serviceOrderFilterParsers,
            ...serviceOrderPeriodParsers,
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

    const setPeriod = (value: { from?: string; to?: string }) => {
        setDateRangeFilter(setFilters, 'od', 'do', value);
    };

    const activeFiltersCount = [
        filters.status,
        filters.sposob,
        filters.od,
        filters.do,
    ].filter(Boolean).length;

    const clearSheetFilters = createClearFiltersHandler(setFilters, {
        status: '',
        sposob: '',
        od: '',
        do: '',
    });

    return (
        <EntitySearchFilters
            card={card}
            searchId={searchId}
            searchLabel={searchLabel}
            searchPlaceholder={searchPlaceholder}
            searchValue={filters.szukaj}
            onSearchChange={setSearch}
            onSearchClear={() => setSearch(null)}
            activeFiltersCount={activeFiltersCount}
            onClearSheetFilters={clearSheetFilters}
            sheetFilters={
                <>
                    {sortSelect}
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
                    {withPeriod && (
                        <FilterSheetField
                            id="service-order-period"
                            label="Okres zakupu"
                        >
                            <DatePicker
                                id="service-order-period"
                                mode="range"
                                value={{ from: filters.od, to: filters.do }}
                                onValueChange={setPeriod}
                                placeholder="Wybierz okres"
                            />
                        </FilterSheetField>
                    )}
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
                containerClassName="flex-1"
                triggerClassName="min-w-0 overflow-hidden"
            />
            <SingleSelect
                label="Typ usługi"
                placeholder="Typ usługi"
                showLabel={false}
                options={serviceOrderServiceTypeOptions}
                value={filters.typ}
                onValueChange={setServiceType}
                containerClassName="flex-1"
                triggerClassName="min-w-0 overflow-hidden"
            />
        </EntitySearchFilters>
    );
};
