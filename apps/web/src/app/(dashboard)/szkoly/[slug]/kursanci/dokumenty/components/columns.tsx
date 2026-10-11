import Link from 'next/link';

import { createColumn } from '@/components/static-table';
import { DocumentStatusBadge } from '@/components/status';
import { Badge } from '@/components/ui/badge';

import { formatDate } from '@/lib/formatters/date';
import { schoolRoutes } from '@/lib/routes';

import type { SchoolCourseDocument } from '../lib/schemas';
import { DocumentActionsDialog } from './DocumentActionsDialog';

interface DocumentColumnsParams {
    schoolSlug: string;
    canManageDocuments: boolean;
}

const formatVerification = (document: SchoolCourseDocument) => {
    if (!document.verifiedAt) return '-';

    const date = formatDate(document.verifiedAt);
    return document.verifiedByName
        ? `${date} · ${document.verifiedByName}`
        : date;
};

export const getDocumentColumns = ({
    schoolSlug,
    canManageDocuments,
}: DocumentColumnsParams) => [
    createColumn<SchoolCourseDocument>({
        header: 'Kursant',
        cell: (document) => (
            <div className="space-y-1">
                <Link
                    href={schoolRoutes.studentTab.format({
                        schoolSlug,
                        courseUuid: document.enrollmentUuid,
                        tab: 'formalnosci',
                    })}
                    className="hover:text-primary-text font-bold transition-colors"
                >
                    {document.studentName}
                </Link>
                <div className="text-muted-foreground text-xs">
                    {document.studentEmail}
                </div>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                    <Badge showIcon={false}>Kat. {document.category}</Badge>
                    <span className="text-muted-foreground text-xs">
                        {document.courseLabel ||
                            `Kurs kat. ${document.category}`}
                    </span>
                </div>
            </div>
        ),
    }),
    createColumn<SchoolCourseDocument>({
        header: 'Dokument',
        cell: (document) => (
            <div className="space-y-1">
                <div className="font-bold">{document.typeLabel}</div>
                <p className="text-muted-foreground max-w-sm text-xs">
                    {document.typeDescription}
                </p>
                {document.validUntil && (
                    <p className="text-muted-foreground text-xs">
                        Ważne do {formatDate(document.validUntil)}.
                    </p>
                )}
                {!document.required && (
                    <Badge variant="secondary" showIcon={false}>
                        Opcjonalny
                    </Badge>
                )}
            </div>
        ),
    }),
    createColumn<SchoolCourseDocument>({
        header: 'Status',
        cell: (document) => <DocumentStatusBadge status={document.status} />,
        width: 'fit',
    }),
    createColumn<SchoolCourseDocument>({
        header: 'Weryfikacja',
        cell: (document) => formatVerification(document),
        cellClassName: 'text-sm',
    }),
    createColumn<SchoolCourseDocument>({
        header: 'Obsługa',
        cell: (document) =>
            canManageDocuments ? (
                <DocumentActionsDialog
                    schoolSlug={schoolSlug}
                    document={document}
                    description={`${document.studentName}, ${document.courseLabel}`}
                />
            ) : (
                <span className="text-muted-foreground text-sm">
                    Tylko podgląd
                </span>
            ),
        width: 'fit',
        role: 'action',
    }),
];
