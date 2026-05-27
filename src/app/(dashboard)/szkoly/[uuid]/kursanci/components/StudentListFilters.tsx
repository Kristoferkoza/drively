'use client';

import { useState, type TransitionStartFunction } from 'react';

import { debounce, parseAsString, useQueryState } from 'nuqs';

import { FiltersSheet } from '@/components/FiltersSheet';
import { SearchInput } from '@/components/inputs/SearchInput';
import { SingleSelect } from '@/components/select';
import { Label } from '@/components/ui/label';

import {
    getLicenseCategoryShortOptions,
    type LicenseCategory,
} from '@/lib/category';

import {
    studentInstructorOptions,
    studentPaymentOptions,
    studentProgressOptions,
    studentSortOptions,
    studentStatusOptions,
} from '../lib/constants';

interface StudentListFiltersProps {
    startTransition: TransitionStartFunction;
    categories: LicenseCategory[];
}

export const StudentListFilters = ({
    startTransition,
    categories,
}: StudentListFiltersProps) => {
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
    const [sortBy, setSortBy] = useQueryState(
        'sortowanie',
        parseAsString
            .withDefault('name-asc')
            .withOptions({ shallow: false, startTransition }),
    );
    const [status, setStatus] = useQueryState(
        'status',
        parseAsString.withDefault('').withOptions({ shallow: false, startTransition }),
    );
    const [instructor, setInstructor] = useQueryState(
        'instruktor',
        parseAsString.withDefault('').withOptions({ shallow: false, startTransition }),
    );
    const [payment, setPayment] = useQueryState(
        'platnosc',
        parseAsString.withDefault('').withOptions({ shallow: false, startTransition }),
    );
    const [progress, setProgress] = useQueryState(
        'postep',
        parseAsString.withDefault('').withOptions({ shallow: false, startTransition }),
    );

    const activeFiltersCount = [status, instructor, payment, progress].filter(
        Boolean,
    ).length;

    const clearSheetFilters = () => {
        void setStatus('');
        void setInstructor('');
        void setPayment('');
        void setProgress('');
    };

    return (
        <div className="space-y-3">
            <div className="space-y-2">
                <Label htmlFor="student-search" className="sr-only">
                    Szukaj kursanta
                </Label>
                <SearchInput
                    id="student-search"
                    placeholder="Szukaj kursanta..."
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

                <SingleSelect
                    label="Sortowanie"
                    showLabel={false}
                    showClearOption={false}
                    options={studentSortOptions}
                    value={sortBy}
                    onValueChange={setSortBy}
                    containerClassName="w-48"
                />

                <FiltersSheet
                    open={isOpen}
                    onOpenChange={setIsOpen}
                    activeFiltersCount={activeFiltersCount}
                    onClear={clearSheetFilters}
                >
                    <SingleSelect
                        label="Status kursu"
                        placeholder="Wybierz status"
                        options={studentStatusOptions}
                        value={status}
                        onValueChange={setStatus}
                        containerClassName="w-full"
                    />
                    <SingleSelect
                        label="Instruktor"
                        placeholder="Wybierz przypisanie"
                        options={studentInstructorOptions}
                        value={instructor}
                        onValueChange={setInstructor}
                        containerClassName="w-full"
                    />
                    <SingleSelect
                        label="Płatność"
                        placeholder="Wybierz status płatności"
                        options={studentPaymentOptions}
                        value={payment}
                        onValueChange={setPayment}
                        containerClassName="w-full"
                    />
                    <SingleSelect
                        label="Postęp"
                        placeholder="Wybierz postęp"
                        options={studentProgressOptions}
                        value={progress}
                        onValueChange={setProgress}
                        containerClassName="w-full"
                    />
                </FiltersSheet>
            </div>
        </div>
    );
};
