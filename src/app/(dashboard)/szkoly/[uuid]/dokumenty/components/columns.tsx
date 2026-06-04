import { CourseDocumentUploadForm } from '@/components/course-readiness/CourseDocumentUploadForm';
import { createColumn } from '@/components/static-table';
import { Badge } from '@/components/ui/badge';

import { formatDate } from '@/lib/formatters/date';

import { uploadSchoolCourseDocument } from '../lib/actions';
import type { SchoolCourseDocument } from '../lib/schemas';
import { DocumentStatusBadge } from './DocumentStatusBadge';
import { DocumentUpdateForm } from './DocumentUpdateForm';

interface DocumentColumnsParams {
    schoolUuid: string;
    canManageDocuments: boolean;
}

const formatVerification = (document: SchoolCourseDocument) => {
    if (!document.verifiedAt) return '—';

    const date = formatDate(document.verifiedAt);
    return document.verifiedByName
        ? `${date} · ${document.verifiedByName}`
        : date;
};

export const getDocumentColumns = ({
    schoolUuid,
    canManageDocuments,
}: DocumentColumnsParams) => [
    createColumn<SchoolCourseDocument>({
        header: 'Kursant',
        cell: (document) => (
            <div className="space-y-1">
                <div className="font-bold">{document.studentName}</div>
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
        header: 'Plik',
        cell: (document) =>
            document.latestAttachment ? (
                <a
                    href={document.latestAttachment.url}
                    target="_blank"
                    rel="noreferrer"
                    className="font-bold underline-offset-4 hover:underline"
                >
                    {document.latestAttachment.originalFilename}
                </a>
            ) : (
                <span className="text-muted-foreground">Brak pliku</span>
            ),
        cellClassName: 'text-sm',
    }),
    createColumn<SchoolCourseDocument>({
        header: 'Weryfikacja',
        cell: (document) => formatVerification(document),
        cellClassName: 'text-sm',
    }),
    createColumn<SchoolCourseDocument>({
        header: 'Obsługa',
        headerClassName: 'min-w-md',
        cell: (document) =>
            canManageDocuments ? (
                <div className="space-y-3">
                    <CourseDocumentUploadForm
                        documentUuid={document.uuid}
                        uploadAction={uploadSchoolCourseDocument.bind(
                            null,
                            schoolUuid,
                        )}
                        compact
                    />
                    <DocumentUpdateForm
                        schoolUuid={schoolUuid}
                        document={document}
                    />
                </div>
            ) : (
                <span className="text-muted-foreground text-sm">
                    Tylko podgląd
                </span>
            ),
    }),
];
