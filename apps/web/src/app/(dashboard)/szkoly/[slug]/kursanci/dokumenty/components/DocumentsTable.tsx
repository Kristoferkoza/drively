import { FileText, SearchX } from 'lucide-react';

import { EmptyState } from '@/components/EmptyState';
import { StaticTable } from '@/components/static-table';

import { getDocumentsEmptyDescription } from '../../../shared/lib/empty-states';
import type { SchoolCourseDocument } from '../lib/schemas';
import { getDocumentColumns } from './columns';

interface DocumentsTableProps {
    schoolSlug: string;
    documents: SchoolCourseDocument[];
    canManageDocuments: boolean;
    hasActiveFilters: boolean;
}

export const DocumentsTable = ({
    schoolSlug,
    documents,
    canManageDocuments,
    hasActiveFilters,
}: DocumentsTableProps) => {
    if (documents.length === 0) {
        return (
            <EmptyState
                variant="card"
                icon={hasActiveFilters ? SearchX : FileText}
                title={
                    hasActiveFilters
                        ? 'Brak pasujących dokumentów'
                        : 'Brak dokumentów'
                }
                description={
                    hasActiveFilters
                        ? 'Żaden dokument nie pasuje do wybranych filtrów. Wyczyść je, żeby zobaczyć całą listę.'
                        : getDocumentsEmptyDescription(canManageDocuments)
                }
            />
        );
    }

    return (
        <StaticTable
            data={documents}
            columns={getDocumentColumns({ schoolSlug, canManageDocuments })}
            getRowKey={(document) => document.uuid}
        />
    );
};
