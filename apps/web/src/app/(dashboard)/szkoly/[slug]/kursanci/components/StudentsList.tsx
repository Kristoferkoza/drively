'use client';

import { useMemo, useTransition } from 'react';

import { Users } from 'lucide-react';

import { EmptyState } from '@/components/EmptyState';
import { Pagination } from '@/components/pagination';
import { StaticTable } from '@/components/static-table';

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
    const [pending, startTransition] = useTransition();
    const columns = useMemo(() => getStudentColumns(schoolSlug), [schoolSlug]);

    return (
        <div className="space-y-4">
            <StudentListFilters
                startTransition={startTransition}
                categories={categories}
            />

            {students.length === 0 ? (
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
            ) : (
                <>
                    <StaticTable
                        data={students}
                        columns={columns}
                        getRowKey={(row) => row.uuid}
                        disabled={pending}
                    />

                    <Pagination
                        totalItems={totalCount}
                        pending={pending}
                        startTransition={startTransition}
                    />
                </>
            )}
        </div>
    );
};
