'use client';

import { Users } from 'lucide-react';

import { EmptyState } from '@/components/EmptyState';
import { FilteredList } from '@/components/FilteredList';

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
}: StaffListProps) => (
    <FilteredList
        filters={(startTransition) => (
            <StaffListFilters startTransition={startTransition} />
        )}
        rows={staff}
        columns={buildStaffColumns(schoolSlug)}
        getRowKey={(row) => row.uuid}
        totalCount={totalCount}
        empty={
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
                        : 'Nowe osoby dołączają kodem dołączenia szkoły, a ich zgłoszenia zatwierdza się na zakładce Zgłoszenia.'
                }
            />
        }
    />
);
