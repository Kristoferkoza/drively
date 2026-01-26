'use client';

import { useTransition } from 'react';

import { parseAsStringLiteral, useQueryState } from 'nuqs';

import { CATEGORY_VALUES } from '@/lib/category';
import type { DrivingSchool } from '@/lib/school/schemas';

import { SchoolCard } from './SchoolCard';
import { SchoolListFilters } from './SchoolsListFilters';

interface SchoolListProps {
    schools: DrivingSchool[];
    totalCount: number;
}

export const SchoolsList = ({ schools }: SchoolListProps) => {
    const [pending, startTransition] = useTransition();

    const [categoryName] = useQueryState(
        'category',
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
            <SchoolListFilters startTransition={startTransition} />

            {/* CARDS */}
            {filteredSchools.length === 0 ? (
                <div className="text-muted-foreground text-sm">
                    Brak szkół dla wybranej kategorii.
                </div>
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

            {/* PAGINATION - TODO */}
            {pending}
        </>
    );
};
