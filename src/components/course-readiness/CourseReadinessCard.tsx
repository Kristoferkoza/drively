import {
    CheckCircle2,
    CircleDashed,
    ClipboardCheck,
    XCircle,
} from 'lucide-react';

import { DateTime } from '@/components/time/DateTime';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import { cn } from '@/lib/cn';
import type {
    CourseReadiness,
    CourseReadinessItemStatus,
} from '@/lib/course-readiness/schemas';
import {
    getDocumentStatusLabel,
    getDocumentStatusVariant,
} from '@/lib/status/documents';
import {
    getReadinessItemStatusLabel,
    getReadinessItemStatusVariant,
} from '@/lib/status/readiness';
import type { FormState } from '@/types/formState';

import { CourseDocumentUploadForm } from './CourseDocumentUploadForm';
import { CourseReadinessBadge } from './CourseReadinessBadge';
import { CourseReadinessForm } from './CourseReadinessForm';

interface CourseReadinessCardProps {
    readiness: CourseReadiness;
    editable?: boolean;
    formAction?: (_prev: FormState, formData: FormData) => Promise<FormState>;
    uploadDocumentAction?: (
        prev: FormState,
        formData: FormData,
    ) => Promise<FormState>;
}

const ReadinessStatusIcon = ({
    status,
}: {
    status: CourseReadinessItemStatus;
}) => {
    if (status === 'COMPLETED') {
        return (
            <CheckCircle2
                className="size-4 shrink-0 text-green-600"
                aria-hidden="true"
            />
        );
    }

    if (status === 'NOT_REQUIRED') {
        return (
            <CircleDashed
                className="text-muted-foreground size-4 shrink-0"
                aria-hidden="true"
            />
        );
    }

    return (
        <XCircle
            className="size-4 shrink-0 text-amber-600"
            aria-hidden="true"
        />
    );
};

export const CourseReadinessCard = ({
    readiness,
    editable = false,
    formAction,
    uploadDocumentAction,
}: CourseReadinessCardProps) => (
    <Card>
        <CardHeader className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-1">
                    <div className="flex items-center gap-2">
                        <ClipboardCheck
                            className="size-5 shrink-0"
                            aria-hidden="true"
                        />
                        <CardTitle>Wymagania formalne</CardTitle>
                    </div>
                    <p className="text-muted-foreground text-sm">
                        Checklistę można traktować jako praktyczny tracker
                        gotowości kursanta do egzaminów.
                    </p>
                </div>
                <CourseReadinessBadge
                    status={readiness.status}
                    label={readiness.badgeLabel}
                />
            </div>
            {readiness.updatedAt && (
                <p className="text-muted-foreground text-xs">
                    Ostatnia aktualizacja:{' '}
                    <DateTime date={readiness.updatedAt} format="datetime" />
                </p>
            )}
        </CardHeader>

        <CardContent className="space-y-5">
            <div className="grid gap-2">
                {readiness.items.map((item) => (
                    <div
                        key={item.key}
                        className={cn(
                            'flex flex-col gap-2 rounded-xl border p-3 sm:flex-row sm:items-center sm:justify-between',
                            item.status === 'COMPLETED' && 'bg-green-50/70',
                            item.status === 'MISSING' && 'bg-amber-50/70',
                        )}
                    >
                        <div className="flex gap-3">
                            <ReadinessStatusIcon status={item.status} />
                            <div className="space-y-1">
                                <div className="text-sm font-bold">
                                    {item.label}
                                </div>
                                {item.description && (
                                    <p className="text-muted-foreground text-xs">
                                        {item.description}
                                    </p>
                                )}
                            </div>
                        </div>
                        <Badge
                            variant={getReadinessItemStatusVariant(item.status)}
                            showIcon={false}
                            className="w-fit"
                        >
                            {getReadinessItemStatusLabel(item.status)}
                        </Badge>
                    </div>
                ))}
            </div>

            {readiness.documents.length > 0 && (
                <div className="space-y-3 rounded-xl border p-4">
                    <h3 className="text-sm font-bold">
                        Dokumenty do dostarczenia
                    </h3>
                    <div className="space-y-2">
                        {readiness.documents.map((document) => (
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
                                                href={
                                                    document.latestAttachment
                                                        .url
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
                                        showIcon={false}
                                        className="w-fit"
                                    >
                                        {getDocumentStatusLabel(
                                            document.status,
                                        )}
                                    </Badge>
                                    {uploadDocumentAction &&
                                        document.status !== 'ACCEPTED' && (
                                            <CourseDocumentUploadForm
                                                documentUuid={document.uuid}
                                                uploadAction={
                                                    uploadDocumentAction
                                                }
                                                compact
                                            />
                                        )}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {readiness.notes && (
                <div className="rounded-xl border p-4">
                    <h3 className="text-sm font-bold">Notatka szkoły</h3>
                    <p className="text-muted-foreground mt-2 text-sm">
                        {readiness.notes}
                    </p>
                </div>
            )}

            {editable && formAction && (
                <CourseReadinessForm
                    readiness={readiness}
                    action={formAction}
                />
            )}
        </CardContent>
    </Card>
);
