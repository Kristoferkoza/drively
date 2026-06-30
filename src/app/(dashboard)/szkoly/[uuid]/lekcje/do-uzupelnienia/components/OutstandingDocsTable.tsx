'use client';

import { FileWarning } from 'lucide-react';

import { EmptyState } from '@/components/EmptyState';
import { StaticTable } from '@/components/static-table';

import type { LessonDocumentationOutstandingItem } from '@/lib/lesson/documentation-schemas';

import { getOutstandingDocsColumns } from './columns';

interface OutstandingDocsTableProps {
    schoolUuid: string;
    items: LessonDocumentationOutstandingItem[];
}

export const OutstandingDocsTable = ({
    schoolUuid,
    items,
}: OutstandingDocsTableProps) => {
    if (items.length === 0) {
        return (
            <EmptyState
                icon={FileWarning}
                title="Brak dokumentacji do uzupełnienia"
                description="Wszystkie zakończone lekcje mają uzupełnioną dokumentację."
            />
        );
    }

    return (
        <StaticTable
            data={items}
            columns={getOutstandingDocsColumns({ schoolUuid })}
            getRowKey={(item) => item.lessonUuid}
        />
    );
};
