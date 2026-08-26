import { Badge } from '@/components/ui/badge';

import type { CourseReadiness } from '@/lib/course-readiness/schemas';
import { attachmentHref } from '@/lib/documents/attachment-href';
import { formatDate } from '@/lib/formatters/date';
import {
    getDocumentStatusLabel,
    getDocumentStatusVariant,
} from '@/lib/status/documents';
import type { FormState } from '@/types/formState';

import { CourseDocumentUploadForm } from '../CourseDocumentUploadForm';

interface CourseReadinessDocumentsProps {
    documents: CourseReadiness['documents'];
    uploadDocumentAction?: (
        prev: FormState,
        formData: FormData,
    ) => Promise<FormState>;
}

/**
 * Anchor of this block, shared with the risks card that links straight to it,
 * so a rename in one place cannot silently break the jump in the other.
 */
export const COURSE_READINESS_DOCUMENTS_ANCHOR = 'dokumenty-do-dostarczenia';

export const CourseReadinessDocuments = ({
    documents,
    uploadDocumentAction,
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
            <h3 className="text-sm font-bold">Dokumenty do dostarczenia</h3>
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
                            {document.latestAttachment && (
                                <p className="text-muted-foreground text-xs">
                                    Ostatni plik:{' '}
                                    <a
                                        href={
                                            attachmentHref(
                                                document.latestAttachment.url,
                                            ) ?? undefined
                                        }
                                        target="_blank"
                                        rel="noreferrer"
                                        className="font-bold underline-offset-4 hover:underline"
                                    >
                                        {
                                            document.latestAttachment
                                                .originalFilename
                                        }
                                    </a>
                                </p>
                            )}
                            {document.note && (
                                <p className="text-xs">
                                    Notatka: {document.note}
                                </p>
                            )}
                        </div>
                        <div className="space-y-2 sm:min-w-56">
                            <Badge
                                variant={getDocumentStatusVariant(
                                    document.status,
                                )}
                                className="w-fit"
                            >
                                {getDocumentStatusLabel(document.status)}
                            </Badge>
                            {uploadDocumentAction &&
                                document.status !== 'ACCEPTED' && (
                                    <CourseDocumentUploadForm
                                        documentUuid={document.uuid}
                                        uploadAction={uploadDocumentAction}
                                        compact
                                    />
                                )}
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};
