'use client';

import { useTransition } from 'react';

import { parseAsStringLiteral, useQueryState } from 'nuqs';

import { EmptyState } from '@/components/EmptyState';
import { Pagination } from '@/components/pagination';

import { CATEGORY_VALUES } from '@/lib/category';

import type { DrivingSchool } from '../lib/schemas';
import { SchoolCard } from './SchoolCard';
import { SchoolListFilters } from './SchoolsListFilters';

interface SchoolListProps {
    schools: DrivingSchool[];
    totalCount: number;
    dateOfBirth: Date;
}

export const SchoolsList = ({ schools, dateOfBirth }: SchoolListProps) => {
    const [pending, startTransition] = useTransition();

    const [categoryName, setCategoryName] = useQueryState(
        'kategoria',
        parseAsStringLiteral(CATEGORY_VALUES).withOptions({
            shallow: false,
            startTransition,
        }),
    );

    const filteredSchools = categoryName
        ? schools.filter((s) =>
              s.courses.some((c) => c.category === categoryName),
          )
        : schools;

    return (
        <>
            {/* FILTERS */}
            <SchoolListFilters
                startTransition={startTransition}
                dateOfBirth={dateOfBirth}
            />

            {/* CARDS */}
            {filteredSchools.length === 0 ? (
                <EmptyState
                    title="Nie znaleźliśmy pasujących szkół"
                    description={`Brak szkół oferujących kategorię ${categoryName}.`}
                    buttonText="Wyczyść kategorię"
                    onButtonClick={() => setCategoryName(null)}
                />
            ) : (
                <div className="space-y-4">
                    {filteredSchools.map((school) => (
                        <SchoolCard
                            key={school.uuid}
                            school={school}
                            selectedCategory={categoryName}
                        />
                    ))}
                </div>
            )}

            <Pagination
                totalItems={filteredSchools.length}
                pending={pending}
                startTransition={startTransition}
            />
        </>
    );
};
