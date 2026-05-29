import { FileText } from 'lucide-react';

import { CourseDocumentUploadForm } from '@/components/course-readiness/CourseDocumentUploadForm';
import { EntityListEmptyState, EntityTable } from '@/components/entity';
import { Badge } from '@/components/ui/badge';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';

import { uploadSchoolCourseDocument } from '../lib/actions';
import type { SchoolCourseDocument } from '../lib/schemas';
import { DocumentStatusBadge } from './DocumentStatusBadge';
import { DocumentUpdateForm } from './DocumentUpdateForm';

interface DocumentsTableProps {
    schoolUuid: string;
    documents: SchoolCourseDocument[];
    canManageDocuments: boolean;
}

const formatVerification = (document: SchoolCourseDocument) => {
    if (!document.verifiedAt) return '—';
    const date = new Intl.DateTimeFormat('pl-PL').format(document.verifiedAt);
    return document.verifiedByName
        ? `${date} · ${document.verifiedByName}`
        : date;
};

export const DocumentsTable = ({
    schoolUuid,
    documents,
    canManageDocuments,
}: DocumentsTableProps) => {
    if (documents.length === 0) {
        return (
            <EntityListEmptyState
                icon={FileText}
                title="Brak dokumentów"
                description="Nie znaleziono dokumentów dla wybranych filtrów."
            />
        );
    }

    return (
        <EntityTable>
            <Table>
                <TableHeader>
                    <TableRow>
                        <TableHead>Kursant</TableHead>
                        <TableHead>Dokument</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Plik</TableHead>
                        <TableHead>Weryfikacja</TableHead>
                        <TableHead className="min-w-md">Obsługa</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {documents.map((document) => (
                        <TableRow key={document.uuid}>
                            <TableCell>
                                <div className="space-y-1">
                                    <div className="font-medium">
                                        {document.studentName}
                                    </div>
                                    <div className="text-muted-foreground text-xs">
                                        {document.studentEmail}
                                    </div>
                                    <div className="flex flex-wrap items-center gap-2 pt-1">
                                        <Badge showIcon={false}>
                                            Kat. {document.category}
                                        </Badge>
                                        <span className="text-muted-foreground text-xs">
                                            {document.courseLabel ||
                                                `Kurs kat. ${document.category}`}
                                        </span>
                                    </div>
                                </div>
                            </TableCell>
                            <TableCell>
                                <div className="space-y-1">
                                    <div className="font-medium">
                                        {document.typeLabel}
                                    </div>
                                    <p className="text-muted-foreground max-w-sm text-xs">
                                        {document.typeDescription}
                                    </p>
                                    {!document.required ? (
                                        <Badge
                                            variant="secondary"
                                            showIcon={false}
                                        >
                                            Opcjonalny
                                        </Badge>
                                    ) : null}
                                </div>
                            </TableCell>
                            <TableCell>
                                <DocumentStatusBadge status={document.status} />
                            </TableCell>
                            <TableCell className="text-sm">
                                {document.latestAttachment ? (
                                    <a
                                        href={document.latestAttachment.url}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="font-medium underline-offset-4 hover:underline"
                                    >
                                        {
                                            document.latestAttachment
                                                .originalFilename
                                        }
                                    </a>
                                ) : (
                                    <span className="text-muted-foreground">
                                        Brak pliku
                                    </span>
                                )}
                            </TableCell>
                            <TableCell className="text-sm">
                                {formatVerification(document)}
                            </TableCell>
                            <TableCell>
                                {canManageDocuments ? (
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
                                )}
                            </TableCell>
                        </TableRow>
                    ))}
                </TableBody>
            </Table>
        </EntityTable>
    );
};
