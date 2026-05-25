import { FileText } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';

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
    return document.verifiedByName ? `${date} · ${document.verifiedByName}` : date;
};

export const DocumentsTable = ({
    schoolUuid,
    documents,
    canManageDocuments,
}: DocumentsTableProps) => {
    if (documents.length === 0) {
        return (
            <Card>
                <CardContent className="flex flex-col items-center justify-center gap-4 py-12 text-center">
                    <div className="bg-muted text-muted-foreground flex size-14 items-center justify-center rounded-full">
                        <FileText className="size-7" aria-hidden="true" />
                    </div>
                    <div className="space-y-1">
                        <h2 className="text-lg font-semibold">Brak dokumentów</h2>
                        <p className="text-muted-foreground max-w-lg text-sm">
                            Nie znaleziono dokumentów dla wybranych filtrów.
                        </p>
                    </div>
                </CardContent>
            </Card>
        );
    }

    return (
        <Table>
            <TableHeader>
                <TableRow>
                    <TableHead>Kursant</TableHead>
                    <TableHead>Dokument</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Weryfikacja</TableHead>
                    <TableHead className="min-w-[28rem]">Obsługa</TableHead>
                </TableRow>
            </TableHeader>
            <TableBody>
                {documents.map((document) => (
                    <TableRow key={document.uuid}>
                        <TableCell>
                            <div className="space-y-1">
                                <div className="font-medium">{document.studentName}</div>
                                <div className="text-muted-foreground text-xs">
                                    {document.studentEmail}
                                </div>
                                <div className="flex flex-wrap items-center gap-2 pt-1">
                                    <Badge variant="default" showIcon={false}>
                                        Kat. {document.category}
                                    </Badge>
                                    <span className="text-muted-foreground text-xs">
                                        {document.courseLabel || `Kurs kat. ${document.category}`}
                                    </span>
                                </div>
                            </div>
                        </TableCell>
                        <TableCell>
                            <div className="space-y-1">
                                <div className="font-medium">{document.typeLabel}</div>
                                <p className="text-muted-foreground max-w-sm text-xs">
                                    {document.typeDescription}
                                </p>
                                {!document.required ? (
                                    <Badge variant="secondary" showIcon={false}>
                                        Opcjonalny
                                    </Badge>
                                ) : null}
                            </div>
                        </TableCell>
                        <TableCell>
                            <DocumentStatusBadge status={document.status} />
                        </TableCell>
                        <TableCell className="text-sm">
                            {formatVerification(document)}
                        </TableCell>
                        <TableCell>
                            {canManageDocuments ? (
                                <DocumentUpdateForm
                                    schoolUuid={schoolUuid}
                                    document={document}
                                />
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
    );
};
