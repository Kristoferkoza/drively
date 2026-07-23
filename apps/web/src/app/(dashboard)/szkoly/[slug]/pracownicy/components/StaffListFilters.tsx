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
    accessOptions,
    roleOptions,
    sortByOptions,
    statusOptions,
} from '../lib/constants';

interface StaffListFiltersProps {
    startTransition: TransitionStartFunction;
}

export const StaffListFilters = ({
    startTransition,
}: StaffListFiltersProps) => {
    const [{ szukaj, rola, sortowanie, status, dostep }, setFilters] =
        useQueryStates(
            {
                szukaj: parseAsString.withDefault(''),
                rola: parseAsString.withDefault(''),
                sortowanie: parseAsString.withDefault('name-asc'),
                status: parseAsString.withDefault(''),
                dostep: parseAsString.withDefault(''),
                strona: parseAsIndex.withDefault(0),
            },
            { shallow: false, startTransition, limitUrlUpdates: debounce(200) },
        );

    const setSearch = createFilterValueSetter(setFilters, 'szukaj');
    const setRole = createFilterValueSetter(setFilters, 'rola');
    const setSortBy = createFilterValueSetter(setFilters, 'sortowanie', {
        emptyValue: 'name-asc',
    });
    const setStatus = createFilterValueSetter(setFilters, 'status');
    const setAccess = createFilterValueSetter(setFilters, 'dostep');

    const activeFiltersCount = [status, dostep].filter(Boolean).length;

    const clearSheetFilters = createClearFiltersHandler(setFilters, {
        status: '',
        dostep: '',
    });

    return (
        <EntitySearchFilters
            card={false}
            searchId="staff-search"
            searchLabel="Szukaj pracownika"
            searchPlaceholder="Szukaj pracownika..."
            searchValue={szukaj}
            onSearchChange={setSearch}
            onSearchClear={() => setSearch(null)}
            activeFiltersCount={activeFiltersCount}
            onClearSheetFilters={clearSheetFilters}
            inlineControlsClassName="flex-col items-stretch sm:flex-row sm:items-center"
            sheetFilters={
                <>
                    <SingleSelect
                        label="Status"
                        placeholder="Wybierz status"
                        options={statusOptions}
                        value={status}
                        onValueChange={setStatus}
                        containerClassName="w-full"
                    />

                    <SingleSelect
                        label="Dostęp"
                        placeholder="Wybierz poziom dostępu"
                        options={accessOptions}
                        value={dostep}
                        onValueChange={setAccess}
                        containerClassName="w-full"
                    />
                </>
            }
        >
            <SingleSelect
                label="Rola"
                placeholder="Wybierz rolę"
                showLabel={false}
                options={roleOptions}
                value={rola}
                onValueChange={setRole}
                containerClassName="w-full min-w-0 sm:flex-1"
                triggerClassName="min-w-0 overflow-hidden"
            />

            <SingleSelect
                label="Sortowanie"
                showLabel={false}
                showClearOption={false}
                options={sortByOptions}
                value={sortowanie}
                onValueChange={setSortBy}
                containerClassName="w-full sm:w-42"
            />
        </EntitySearchFilters>
    );
};
