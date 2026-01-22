'use client';

import type { Category } from '@/lib/category';
import { SchoolCard } from './SchoolCard';
import type { DrivingSchool } from '@/lib/school/schemas';

interface SchoolListProps {
    schools: DrivingSchool[];
    totalCount: number
    selectedCategory: Category;
}

export const SchoolsList = ({ schools, selectedCategory }: SchoolListProps) => {
    return (
        <div>
            {/* FILTERS */}

            {/* CARDS */}
            <SchoolCard school={schools[0]} selectedCategory={selectedCategory} />

            {/* PAGINATION */}
        </div>
    );
};
