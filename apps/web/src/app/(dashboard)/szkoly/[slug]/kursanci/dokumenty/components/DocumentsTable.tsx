import { FileText } from 'lucide-react';

import { EmptyState } from '@/components/EmptyState';
import { StaticTable } from '@/components/static-table';

import type { SchoolCourseDocument } from '../lib/schemas';
import { getDocumentColumns } from './columns';

interface DocumentsTableProps {
    schoolSlug: string;
    documents: SchoolCourseDocument[];
    canManageDocuments: boolean;
}

export const DocumentsTable = ({
    schoolSlug,
    documents,
    canManageDocuments,
}: DocumentsTableProps) => {
    if (documents.length === 0) {
        return (
            <EmptyState
                variant="card"
                icon={FileText}
                title="Brak dokumentów"
                description="Nie znaleziono dokumentów dla wybranych filtrów."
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
