'use client';

import { useTransition } from 'react';

import type { Category } from '@/lib/category';
import type { DrivingSchool } from '@/lib/school/schemas';

import { SchoolCard } from './SchoolCard';
import { SchoolListFilters } from './SchoolsListFilters';

interface SchoolListProps {
    schools: DrivingSchool[];
    totalCount: number;
    selectedCategory: Category;
}

export const SchoolsList = ({ schools, selectedCategory }: SchoolListProps) => {
    const [pending, startTransition] = useTransition();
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
                        selectedCategory={selectedCategory}
                    />
                ))}
            </div>

            {/* PAGINATION - TODO */}
            {pending}
        </>
    );
};
