'use client';

import type { Category } from '@/lib/category';
import { SchoolCard } from './SchoolCard';
import type { DrivingSchool } from '../lib/constants';

interface SchoolListProps {
    schools: DrivingSchool[];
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
