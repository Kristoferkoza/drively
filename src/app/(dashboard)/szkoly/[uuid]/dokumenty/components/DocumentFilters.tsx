'use client';

import type { TransitionStartFunction } from 'react';

import {
    EntitySearchFilters,
    useUrlStringFilter,
} from '@/components/entity/filters';
import { SingleSelect } from '@/components/select';

import {
    getLicenseCategoryShortOptions,
    type LicenseCategory,
} from '@/lib/category';

import { documentStatusOptions, documentTypeOptions } from '../lib/constants';

interface DocumentFiltersProps {
    startTransition: TransitionStartFunction;
    categories: LicenseCategory[];
}

export const DocumentFilters = ({
    startTransition,
    categories,
}: DocumentFiltersProps) => {
    const categoryOptions = getLicenseCategoryShortOptions(categories);
    const [search, setSearch] = useUrlStringFilter({
        key: 'szukaj',
        debounceMs: 200,
        startTransition,
    });
    const [category, setCategory] = useUrlStringFilter({
        key: 'kategoria',
        startTransition,
    });
    const [type, setType] = useUrlStringFilter({
        key: 'typ',
        startTransition,
    });
    const [status, setStatus] = useUrlStringFilter({
        key: 'status',
        startTransition,
    });

    const activeFiltersCount = [type, status].filter(Boolean).length;

    const clearSheetFilters = () => {
        void setType('');
        void setStatus('');
    };

    return (
        <EntitySearchFilters
            searchId="document-search"
            searchLabel="Szukaj kursanta lub dokumentu"
            searchPlaceholder="Szukaj kursanta, maila, kursu lub numeru dokumentu..."
            searchValue={search}
            onSearchChange={(value) => void setSearch(value)}
            onSearchClear={() => void setSearch(null)}
            activeFiltersCount={activeFiltersCount}
            onClearSheetFilters={clearSheetFilters}
            sheetFilters={
                <>
                    <SingleSelect
                        label="Typ dokumentu"
                        placeholder="Wybierz typ"
                        options={documentTypeOptions}
                        value={type}
                        onValueChange={setType}
                        containerClassName="w-full"
                    />
                    <SingleSelect
                        label="Status dokumentu"
                        placeholder="Wybierz status"
                        options={documentStatusOptions}
                        value={status}
                        onValueChange={setStatus}
                        containerClassName="w-full"
                    />
                </>
            }
        >
            <SingleSelect
                label="Kategoria"
                placeholder="Kategoria"
                showLabel={false}
                options={categoryOptions}
                value={category}
                onValueChange={setCategory}
                containerClassName="min-w-0 flex-1"
                triggerClassName="min-w-0 overflow-hidden"
            />
        </EntitySearchFilters>
    );
};
