'use client';

import { useState, type TransitionStartFunction } from 'react';

import { debounce, parseAsString, useQueryState } from 'nuqs';

import { EntityFiltersCard } from '@/components/entity';
import { FiltersSheet } from '@/components/FiltersSheet';
import { SearchInput } from '@/components/inputs/SearchInput';
import { SingleSelect } from '@/components/select';
import { Label } from '@/components/ui/label';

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
    const [isOpen, setIsOpen] = useState(false);
    const categoryOptions = getLicenseCategoryShortOptions(categories);
    const [search, setSearch] = useQueryState(
        'szukaj',
        parseAsString.withDefault('').withOptions({
            shallow: false,
            limitUrlUpdates: debounce(200),
            startTransition,
        }),
    );
    const [category, setCategory] = useQueryState(
        'kategoria',
        parseAsString.withDefault('').withOptions({ shallow: false, startTransition }),
    );
    const [type, setType] = useQueryState(
        'typ',
        parseAsString.withDefault('').withOptions({ shallow: false, startTransition }),
    );
    const [status, setStatus] = useQueryState(
        'status',
        parseAsString.withDefault('').withOptions({ shallow: false, startTransition }),
    );

    const activeFiltersCount = [type, status].filter(Boolean).length;

    const clearSheetFilters = () => {
        void setType('');
        void setStatus('');
    };

    return (
        <EntityFiltersCard contentClassName="space-y-3">
            <div className="space-y-2">
                <Label htmlFor="document-search" className="sr-only">
                    Szukaj kursanta lub dokumentu
                </Label>
                <SearchInput
                    id="document-search"
                    placeholder="Szukaj kursanta, maila, kursu lub numeru dokumentu..."
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    onClear={() => setSearch(null)}
                    className="w-full"
                />
            </div>

            <div className="flex min-w-0 items-center gap-2">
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

                <FiltersSheet
                    open={isOpen}
                    onOpenChange={setIsOpen}
                    activeFiltersCount={activeFiltersCount}
                    onClear={clearSheetFilters}
                >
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
                </FiltersSheet>
            </div>
        </EntityFiltersCard>
    );
};
