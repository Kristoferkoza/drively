'use client';

import { useState, type TransitionStartFunction } from 'react';

import { debounce, parseAsString, useQueryState } from 'nuqs';

import { EntityFiltersCard } from '@/components/entity';
import { FiltersSheet } from '@/components/FiltersSheet';
import { SearchInput } from '@/components/inputs/SearchInput';
import { SingleSelect } from '@/components/select';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

import {
    getLicenseCategoryCodeOptions,
    type LicenseCategory,
} from '@/lib/category';

import { financeStatusOptions } from '../lib/constants';

interface FinanceFiltersProps {
    startTransition: TransitionStartFunction;
    categories: LicenseCategory[];
}

export const FinanceFilters = ({
    startTransition,
    categories,
}: FinanceFiltersProps) => {
    const [isOpen, setIsOpen] = useState(false);
    const categoryOptions = getLicenseCategoryCodeOptions(categories);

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
    const [status, setStatus] = useQueryState(
        'status',
        parseAsString.withDefault('').withOptions({ shallow: false, startTransition }),
    );
    const [dateFrom, setDateFrom] = useQueryState(
        'od',
        parseAsString.withDefault('').withOptions({ shallow: false, startTransition }),
    );
    const [dateTo, setDateTo] = useQueryState(
        'do',
        parseAsString.withDefault('').withOptions({ shallow: false, startTransition }),
    );

    const activeFiltersCount = [status, dateFrom, dateTo].filter(Boolean).length;

    const clearSheetFilters = () => {
        void setStatus('');
        void setDateFrom('');
        void setDateTo('');
    };

    return (
        <EntityFiltersCard contentClassName="space-y-3">
            <div className="space-y-2">
                <Label htmlFor="finance-search" className="sr-only">
                    Szukaj kursanta lub kursu
                </Label>
                <SearchInput
                    id="finance-search"
                    placeholder="Szukaj kursanta, maila lub kursu..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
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
                        label="Status płatności"
                        placeholder="Wybierz status"
                        options={financeStatusOptions}
                        value={status}
                        onValueChange={setStatus}
                        containerClassName="w-full"
                    />

                    <div className="grid gap-4 md:grid-cols-2">
                        <div className="space-y-2">
                            <Label htmlFor="finance-date-from">Od</Label>
                            <Input
                                id="finance-date-from"
                                type="date"
                                value={dateFrom}
                                onChange={(e) => setDateFrom(e.target.value)}
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="finance-date-to">Do</Label>
                            <Input
                                id="finance-date-to"
                                type="date"
                                value={dateTo}
                                onChange={(e) => setDateTo(e.target.value)}
                            />
                        </div>
                    </div>
                </FiltersSheet>
            </div>
        </EntityFiltersCard>
    );
};
