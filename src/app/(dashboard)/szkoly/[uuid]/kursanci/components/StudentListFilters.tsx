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
    const [sortBy, setSortBy] = useUrlStringFilter({
        key: 'sortowanie',
        defaultValue: 'name-asc',
        startTransition,
    });
    const [status, setStatus] = useUrlStringFilter({
        key: 'status',
        startTransition,
    });
    const [instructor, setInstructor] = useUrlStringFilter({
        key: 'instruktor',
        startTransition,
    });
    const [payment, setPayment] = useUrlStringFilter({
        key: 'platnosc',
        startTransition,
    });
    const [progress, setProgress] = useUrlStringFilter({
        key: 'postep',
        startTransition,
    });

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
        <EntitySearchFilters
            card={false}
            searchId="student-search"
            searchLabel="Szukaj kursanta"
            searchPlaceholder="Szukaj kursanta..."
            searchValue={search}
            onSearchChange={(value) => void setSearch(value)}
            onSearchClear={() => void setSearch(null)}
            activeFiltersCount={activeFiltersCount}
            onClearSheetFilters={clearSheetFilters}
            sheetFilters={
                <>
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

            <SingleSelect
                label="Sortowanie"
                showLabel={false}
                showClearOption={false}
                options={studentSortOptions}
                value={sortBy}
                onValueChange={setSortBy}
                containerClassName="w-48"
            />
        </EntitySearchFilters>
    );
};
