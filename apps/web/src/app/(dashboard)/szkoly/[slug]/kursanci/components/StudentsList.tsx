'use client';

import { useMemo } from 'react';

import { Users } from 'lucide-react';

import { EmptyState } from '@/components/EmptyState';
import { FilteredList } from '@/components/FilteredList';

import type { LicenseCategory } from '@/lib/category';

import { getStudentsEmptyDescription } from '../../shared/lib/empty-states';
import type { SchoolStudent } from '../lib/schemas';
import { StudentListFilters } from './StudentListFilters';
import { getStudentColumns } from './columns';

interface StudentsListProps {
    schoolSlug: string;
    students: SchoolStudent[];
    totalCount: number;
    categories: LicenseCategory[];
    /** Whether a filter narrowed this list, so the empty state blames the right thing. */
    filtered: boolean;
    role: { canManageStudents: boolean; canTeachLessons: boolean };
}

export const StudentsList = ({
    schoolSlug,
    students,
    totalCount,
    categories,
    filtered,
    role,
}: StudentsListProps) => {
    const columns = useMemo(() => getStudentColumns(schoolSlug), [schoolSlug]);

    return (
        <FilteredList
            filters={(startTransition) => (
                <StudentListFilters
                    startTransition={startTransition}
                    categories={categories}
                />
            )}
            rows={students}
            columns={columns}
            getRowKey={(row) => row.uuid}
            totalCount={totalCount}
            empty={
                <EmptyState
                    icon={Users}
                    title={
                        filtered
                            ? 'Brak kursantów dla wybranych filtrów'
                            : 'Brak kursantów w tej szkole'
                    }
                    description={
                        filtered
                            ? 'Zmień wyszukiwanie albo zawężenie listy, aby zobaczyć pozostałych kursantów.'
                            : getStudentsEmptyDescription(role)
                    }
                />
            }
        />
    );
};
