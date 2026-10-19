import type { ReactNode } from 'react';

import { Heading } from '@/components/Heading';
import { Badge } from '@/components/ui/badge';

import { getLearnerDocumentHint } from '@/lib/course-readiness/progress';
import type { CourseReadiness } from '@/lib/course-readiness/schemas';
import { formatDate } from '@/lib/formatters/date';
import {
    getDocumentStateLabel,
    getDocumentStateVariant,
} from '@/lib/status/documents';

interface CourseReadinessDocumentsProps {
    documents: CourseReadiness['documents'];
    documentAction?: (
        document: CourseReadiness['documents'][number],
    ) => ReactNode;
    /** Only the learner is told how to hand a document over; staff take it in. */
    viewerIsLearner?: boolean;
}

// Shared with the risks card that links here, so a rename in one place cannot
// silently break the jump in the other.
export const COURSE_READINESS_DOCUMENTS_ANCHOR = 'dokumenty-do-dostarczenia';

export const CourseReadinessDocuments = ({
    documents,
    documentAction,
    viewerIsLearner = false,
}: CourseReadinessDocumentsProps) => {
    if (documents.length === 0) return null;

    return (
        // The risks card links straight here, so the block needs a name to be
        // linked to and room above it: without `scroll-mt` the browser parks
        // the heading flush against the top edge of the scroll container.
        <div
            id={COURSE_READINESS_DOCUMENTS_ANCHOR}
            className="scroll-mt-6 space-y-3 rounded-md border p-4"
        >
            <Heading level={3}>Dokumenty do dostarczenia</Heading>
            <div className="divide-border divide-y">
                {documents.map((document) => (
                    <div
                        key={document.uuid}
                        className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                    >
                        <div className="space-y-1">
                            <div className="text-sm font-bold">
                                {document.typeLabel}
                            </div>
                            <p className="text-muted-foreground text-xs">
                                {document.typeDescription}
                            </p>
                            {document.validUntil && (
                                <p className="text-muted-foreground text-xs">
                                    Ważne do {formatDate(document.validUntil)}.
                                </p>
                            )}
                            {document.note && (
                                <p className="text-xs">
                                    Notatka: {document.note}
                                </p>
                            )}
                            {viewerIsLearner &&
                                getLearnerDocumentHint(document.state) && (
                                    <p className="text-xs">
                                        {getLearnerDocumentHint(document.state)}
                                    </p>
                                )}
                        </div>
                        <div className="flex flex-wrap items-center gap-2 sm:min-w-56 sm:justify-end">
                            <Badge
                                variant={getDocumentStateVariant(
                                    document.state,
                                )}
                                className="w-fit"
                            >
                                {getDocumentStateLabel(document.state)}
                            </Badge>
                            {documentAction?.(document)}
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};
