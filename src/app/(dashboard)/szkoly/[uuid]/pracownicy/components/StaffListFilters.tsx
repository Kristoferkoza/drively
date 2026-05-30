'use client';

import type { TransitionStartFunction } from 'react';

import {
    EntitySearchFilters,
    useUrlStringFilter,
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
    const [search, setSearch] = useUrlStringFilter({
        key: 'szukaj',
        debounceMs: 200,
        startTransition,
    });
    const [role, setRole] = useUrlStringFilter({
        key: 'rola',
        startTransition,
    });
    const [sortBy, setSortBy] = useUrlStringFilter({
        key: 'sortowanie',
        defaultValue: 'name-asc',
        startTransition,
    });
    const [status, setStatus] = useUrlStringFilter({
        key: 'status',
        startTransition,
    });
    const [access, setAccess] = useUrlStringFilter({
        key: 'dostep',
        startTransition,
    });

    const activeFiltersCount = [status, access].filter(Boolean).length;

    const clearSheetFilters = () => {
        void setStatus('');
        void setAccess('');
    };

    return (
        <EntitySearchFilters
            card={false}
            searchId="staff-search"
            searchLabel="Szukaj pracownika"
            searchPlaceholder="Szukaj pracownika..."
            searchValue={search}
            onSearchChange={(value) => void setSearch(value)}
            onSearchClear={() => void setSearch(null)}
            activeFiltersCount={activeFiltersCount}
            onClearSheetFilters={clearSheetFilters}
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
                        value={access}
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
                value={role}
                onValueChange={setRole}
                containerClassName="min-w-0 flex-1"
                triggerClassName="min-w-0 overflow-hidden"
            />

            <SingleSelect
                label="Sortowanie"
                showLabel={false}
                showClearOption={false}
                options={sortByOptions}
                value={sortBy}
                onValueChange={setSortBy}
                containerClassName="w-42"
            />
        </EntitySearchFilters>
    );
};
