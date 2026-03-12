'use client';

import { useTransition } from 'react';

import { Pagination } from '@/components/pagination';
import { StaticTable } from '@/components/static-table';

import type { StaffMember } from '../lib/schemas';
import { staffColumns } from './columns';

interface StaffListProps {
    staff: StaffMember[];
    totalCount: number;
}

export const StaffList = ({ staff, totalCount }: StaffListProps) => {
    const [pending, startTransition] = useTransition();
    return (
        <div className="space-y-4">
            {/* FILTERS */}
            {/* <StudentPastMeetingsFilters
                startTransition={startTransition}
            /> */}

            <StaticTable
                data={staff}
                columns={staffColumns}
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
