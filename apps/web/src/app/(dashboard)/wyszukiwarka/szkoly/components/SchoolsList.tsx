'use client';

import { useTransition } from 'react';

import { parseAsString, parseAsStringLiteral, useQueryState } from 'nuqs';

import { EmptyState, EmptyStateAction } from '@/components/EmptyState';
import { Pagination } from '@/components/pagination';

import type { PublicCity } from '@/app/(public)/szkoly-jazdy/lib/schemas';
import { CATEGORY_VALUES, type LicenseCategory } from '@/lib/category';
import { searchRoutes } from '@/lib/routes';

import type { DrivingSchool } from '../lib/schemas';
import { SchoolCard } from './SchoolCard';
import { SchoolListFilters } from './SchoolsListFilters';

interface SchoolListProps {
    schools: DrivingSchool[];
    totalCount: number;
    categories: LicenseCategory[];
    cities: PublicCity[];
}

export const SchoolsList = ({
    schools,
    totalCount,
    categories,
    cities,
}: SchoolListProps) => {
    const [pending, startTransition] = useTransition();

    const [categoryName, setCategoryName] = useQueryState(
        'kategoria',
        parseAsStringLiteral(CATEGORY_VALUES).withOptions({
            shallow: false,
            startTransition,
        }),
    );

    const [courseMode] = useQueryState(
        'trybKursu',
        parseAsString.withOptions({
            shallow: false,
            startTransition,
        }),
    );

    return (
        <>
            <SchoolListFilters
                categories={categories}
                cities={cities}
                startTransition={startTransition}
            />

            {!categoryName ? (
                <EmptyState
                    title="Wybierz kategorię kursu"
                    description="Najpierw wskaż kategorię prawa jazdy, żeby porównać właściwe ceny, warianty kursów i wymagania formalne."
                    action={
                        <EmptyStateAction
                            href={searchRoutes.categoryPicker.format()}
                        >
                            Wybierz kategorię
                        </EmptyStateAction>
                    }
                />
            ) : schools.length === 0 ? (
                <EmptyState
                    title="Nie znaleźliśmy pasujących szkół"
                    description={`Brak aktywnych, zweryfikowanych ofert dla kategorii ${categoryName}.`}
                    action={
                        <EmptyStateAction onClick={() => setCategoryName(null)}>
                            Zmień kategorię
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
                            selectedCourseMode={courseMode}
                        />
                    ))}
                </div>
            )}

            {categoryName && (
                <Pagination
                    totalItems={totalCount}
                    pending={pending}
                    startTransition={startTransition}
                />
            )}
        </>
    );
};
