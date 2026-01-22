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
        <div>
            {/* FILTERS */}
            <SchoolListFilters startTransition={startTransition} />

            {/* CARDS */}
            <SchoolCard
                school={schools[0]}
                selectedCategory={selectedCategory}
            />

            {/* PAGINATION - TODO */}
            {pending}
        </div>
    );
};
