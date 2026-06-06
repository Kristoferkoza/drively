'use client';

import { useTransition } from 'react';

import { parseAsStringLiteral, useQueryState } from 'nuqs';

import { EmptyState, EmptyStateAction } from '@/components/EmptyState';
import { Pagination } from '@/components/pagination';

import { CATEGORY_VALUES, type LicenseCategory } from '@/lib/category';

import type { DrivingSchool } from '../lib/schemas';
import { SchoolCard } from './SchoolCard';
import { SchoolListFilters } from './SchoolsListFilters';

interface SchoolListProps {
    schools: DrivingSchool[];
    totalCount: number;
    categories: LicenseCategory[];
}

export const SchoolsList = ({
    schools,
    totalCount,
    categories,
}: SchoolListProps) => {
    const [pending, startTransition] = useTransition();

    const [categoryName, setCategoryName] = useQueryState(
        'kategoria',
        parseAsStringLiteral(CATEGORY_VALUES).withOptions({
            shallow: false,
            startTransition,
        }),
    );

    return (
        <>
            <SchoolListFilters
                categories={categories}
                startTransition={startTransition}
            />

            {schools.length === 0 ? (
                <EmptyState
                    title="Nie znaleźliśmy pasujących szkół"
                    description={
                        categoryName
                            ? `Brak aktywnych, zweryfikowanych ofert dla kategorii ${categoryName}.`
                            : 'Zmień filtry albo spróbuj wpisać inne miasto.'
                    }
                    action={
                        <EmptyStateAction onClick={() => setCategoryName(null)}>
                            Wyczyść kategorię
                        </EmptyStateAction>
                    }
                />
            ) : (
                <div className="space-y-4">
                    {schools.map((school) => (
                        <SchoolCard
                            key={school.uuid}
                            school={school}
                            selectedCategory={categoryName}
                        />
                    ))}
                </div>
            )}

            <Pagination
                totalItems={totalCount}
                pending={pending}
                startTransition={startTransition}
            />
        </>
    );
};
