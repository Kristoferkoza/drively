import { Badge } from '@/components/ui/badge';

import type { CourseReadiness } from '@/lib/course-readiness/schemas';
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

export const CourseReadinessDocuments = ({
    documents,
    uploadDocumentAction,
}: CourseReadinessDocumentsProps) => {
    if (documents.length === 0) return null;

    return (
        <div className="space-y-3 rounded-xl border p-4">
            <h3 className="text-sm font-bold">Dokumenty do dostarczenia</h3>
            <div className="space-y-2">
                {documents.map((document) => (
                    <div
                        key={document.uuid}
                        className="bg-muted flex flex-col gap-2 rounded-lg p-3 sm:flex-row sm:items-center sm:justify-between"
                    >
                        <div className="space-y-1">
                            <div className="text-sm font-bold">
                                {document.typeLabel}
                            </div>
                            <p className="text-muted-foreground text-xs">
                                {document.typeDescription}
                            </p>
                            {document.latestAttachment && (
                                <p className="text-muted-foreground text-xs">
                                    Ostatni plik:{' '}
                                    <a
                                        href={document.latestAttachment.url}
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
                                showIcon={false}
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
