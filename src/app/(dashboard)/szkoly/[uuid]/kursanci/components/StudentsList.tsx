'use client';

import { useMemo, useTransition } from 'react';

import { Pagination } from '@/components/pagination';
import { StaticTable } from '@/components/static-table';

import type { LicenseCategory } from '@/lib/category';

import type { SchoolStudent } from '../lib/schemas';
import { StudentListFilters } from './StudentListFilters';
import { getStudentColumns } from './columns';

interface StudentsListProps {
    schoolUuid: string;
    students: SchoolStudent[];
    totalCount: number;
    categories: LicenseCategory[];
}

export const StudentsList = ({
    schoolUuid,
    students,
    totalCount,
    categories,
}: StudentsListProps) => {
    const [pending, startTransition] = useTransition();
    const columns = useMemo(() => getStudentColumns(schoolUuid), [schoolUuid]);

    return (
        <div className="space-y-4">
            <StudentListFilters
                startTransition={startTransition}
                categories={categories}
            />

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
        </div>
    );
};
