'use client';

import { useState, type TransitionStartFunction } from 'react';

import { debounce, parseAsString, useQueryState } from 'nuqs';

import { FiltersSheet } from '@/components/FiltersSheet';
import { SearchInput } from '@/components/inputs/SearchInput';
import { SingleSelect } from '@/components/select';
import { Label } from '@/components/ui/label';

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
    const [isOpen, setIsOpen] = useState(false);

    const [search, setSearch] = useQueryState(
        'szukaj',
        parseAsString.withDefault('').withOptions({
            shallow: false,
            limitUrlUpdates: debounce(200),
            startTransition,
        }),
    );

    const [role, setRole] = useQueryState(
        'rola',
        parseAsString
            .withDefault('')
            .withOptions({ shallow: false, startTransition }),
    );

    const [sortBy, setSortBy] = useQueryState(
        'sortowanie',
        parseAsString
            .withDefault('name-asc')
            .withOptions({ shallow: false, startTransition }),
    );

    const [status, setStatus] = useQueryState(
        'status',
        parseAsString
            .withDefault('')
            .withOptions({ shallow: false, startTransition }),
    );

    const [access, setAccess] = useQueryState(
        'dostep',
        parseAsString
            .withDefault('')
            .withOptions({ shallow: false, startTransition }),
    );

    const activeFiltersCount = [status, access].filter(Boolean).length;

    const clearSheetFilters = () => {
        void setStatus('');
        void setAccess('');
    };

    return (
        <div className="space-y-3">
            <div className="space-y-2">
                <Label htmlFor="staff-search" className="sr-only">
                    Szukaj pracownika
                </Label>
                <SearchInput
                    id="staff-search"
                    placeholder="Szukaj pracownika..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    onClear={() => setSearch(null)}
                    className="w-full"
                />
            </div>

            <div className="flex min-w-0 items-center gap-2">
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

                <FiltersSheet
                    open={isOpen}
                    onOpenChange={setIsOpen}
                    activeFiltersCount={activeFiltersCount}
                    onClear={clearSheetFilters}
                >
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
                </FiltersSheet>
            </div>
        </div>
    );
};
