'use client';

import type { TransitionStartFunction } from 'react';

import { parseAsIndex, parseAsString, useQueryStates } from 'nuqs';

import {
    EntitySearchFilters,
    createFilterValueSetter,
    setFiltersWithPageReset,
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
    const [{ szukaj, kategoria, typ, status }, setFilters] = useQueryStates(
        {
            szukaj: parseAsString.withDefault(''),
            kategoria: parseAsString.withDefault(''),
            typ: parseAsString.withDefault(''),
            status: parseAsString.withDefault(''),
            page: parseAsIndex.withDefault(0),
        },
        { shallow: false, startTransition },
    );

    const setSearch = createFilterValueSetter(setFilters, 'szukaj');
    const setCategory = createFilterValueSetter(setFilters, 'kategoria');
    const setType = createFilterValueSetter(setFilters, 'typ');
    const setStatus = createFilterValueSetter(setFilters, 'status');

    const activeFiltersCount = [typ, status].filter(Boolean).length;

    const clearSheetFilters = () => {
        setFiltersWithPageReset(setFilters, {
            typ: '',
            status: '',
        });
    };

    return (
        <EntitySearchFilters
            searchId="document-search"
            searchLabel="Szukaj kursanta lub dokumentu"
            searchPlaceholder="Szukaj kursanta, maila, kursu lub numeru dokumentu..."
            searchValue={szukaj}
            onSearchChange={setSearch}
            onSearchClear={() => setSearch(null)}
            activeFiltersCount={activeFiltersCount}
            onClearSheetFilters={clearSheetFilters}
            sheetFilters={
                <>
                    <SingleSelect
                        label="Typ dokumentu"
                        placeholder="Wybierz typ"
                        options={documentTypeOptions}
                        value={typ}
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
                value={kategoria}
                onValueChange={setCategory}
                containerClassName="min-w-0 flex-1"
                triggerClassName="min-w-0 overflow-hidden"
            />
        </EntitySearchFilters>
    );
};
