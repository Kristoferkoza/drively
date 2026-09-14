import { FileText } from 'lucide-react';

import { EmptyState, EmptyStateAction } from '@/components/EmptyState';
import { Heading } from '@/components/Heading';
import { DocumentStatusBadge } from '@/components/status';

import { formatDate } from '@/lib/formatters/date';

import type { SchoolStudentDetail } from '../lib/schemas';

interface StudentCourseDocumentsCardProps {
    documents: SchoolStudentDetail['documents'];
    /** Link to the formalities tab: the empty state leads to an action. */
    formalitiesHref?: string;
}

export const StudentCourseDocumentsCard = ({
    documents,
    formalitiesHref,
}: StudentCourseDocumentsCardProps) => (
    <div className="bg-card space-y-3 rounded-lg border p-4">
        <Heading level={2} size="sm">
            Dokumenty
        </Heading>
        {documents.length > 0 ? (
            <div className="space-y-2">
                {documents.map((document) => (
                    <div
                        key={document.uuid}
                        className="bg-muted flex flex-col gap-2 rounded-none p-3 sm:flex-row sm:items-center sm:justify-between"
                    >
                        <div className="space-y-1 text-sm">
                            <div className="font-bold">
                                {document.typeLabel}
                            </div>
                            <div className="text-muted-foreground text-xs">
                                {document.documentNumber ||
                                    document.typeDescription}
                            </div>
                            {document.validUntil && (
                                <div className="text-muted-foreground text-xs">
                                    Ważne do {formatDate(document.validUntil)}.
                                </div>
                            )}
                        </div>
                        <DocumentStatusBadge status={document.status} />
                    </div>
                ))}
            </div>
        ) : (
            <EmptyState
                icon={FileText}
                title="Brak dokumentów"
                description="Do tego kursu nie przypisano jeszcze dokumentów."
                variant="inline"
                action={
                    formalitiesHref && (
                        <EmptyStateAction
                            href={formalitiesHref}
                            variant="outline"
                            size="sm"
                        >
                            Przejdź do formalności
                        </EmptyStateAction>
                    )
                }
            />
        )}
    </div>
);
