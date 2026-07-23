'use client';

import { useTransition } from 'react';

import { Pagination } from '@/components/pagination';
import { StaticTable } from '@/components/static-table';

import type { StaffMember } from '../lib/schemas';
import { StaffListFilters } from './StaffListFilters';
import { buildStaffColumns } from './columns';

interface StaffListProps {
    staff: StaffMember[];
    totalCount: number;
    schoolSlug: string;
}

export const StaffList = ({
    staff,
    totalCount,
    schoolSlug,
}: StaffListProps) => {
    const [pending, startTransition] = useTransition();

    return (
        <div className="space-y-4">
            <StaffListFilters startTransition={startTransition} />

            <StaticTable
                data={staff}
                columns={buildStaffColumns(schoolSlug)}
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
