'use client';

import { useTransition } from 'react';

import { Users } from 'lucide-react';

import { EmptyState } from '@/components/EmptyState';
import { Pagination } from '@/components/pagination';
import { StaticTable } from '@/components/static-table';

import type { StaffMember } from '../lib/schemas';
import { StaffListFilters } from './StaffListFilters';
import { buildStaffColumns } from './columns';

interface StaffListProps {
    staff: StaffMember[];
    totalCount: number;
    schoolSlug: string;
    /** Whether a filter narrowed this list, so the empty state blames the right thing. */
    filtered: boolean;
}

export const StaffList = ({
    staff,
    totalCount,
    schoolSlug,
    filtered,
}: StaffListProps) => {
    const [pending, startTransition] = useTransition();

    return (
        <div className="space-y-4">
            <StaffListFilters startTransition={startTransition} />

            {staff.length === 0 ? (
                <EmptyState
                    icon={Users}
                    title={
                        filtered
                            ? 'Brak pracowników dla wybranych filtrów'
                            : 'Brak pracowników w tej szkole'
                    }
                    description={
                        filtered
                            ? 'Zmień wyszukiwanie albo zawężenie listy, aby zobaczyć pozostałych pracowników.'
                            : 'Gdy zaprosisz pierwszą osobę do zespołu, pojawi się na tej liście.'
                    }
                />
            ) : (
                <>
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
                </>
            )}
        </div>
    );
};
