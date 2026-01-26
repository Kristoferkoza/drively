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

    return (
        <>
            {/* FILTERS */}
            <SchoolListFilters startTransition={startTransition} />

            {/* CARDS */}
            <div className="space-y-4">
                {schools.map((school) => (
                    <SchoolCard
                        key={school.uuid}
                        school={school}
                        selectedCategory={categoryName}
                    />
                ))}
            </div>

            {/* PAGINATION - TODO */}
            {pending}
        </>
    );
};
