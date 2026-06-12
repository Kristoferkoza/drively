import { ClipboardCheck } from 'lucide-react';

import { DateTime } from '@/components/time/DateTime';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import type { CourseReadiness } from '@/lib/course-readiness/schemas';
import type { FormState } from '@/types/formState';

import { CourseReadinessBadge } from './CourseReadinessBadge';
import { CourseReadinessForm } from './CourseReadinessForm';
import { CourseReadinessDocuments } from './readiness-card/CourseReadinessDocuments';
import { CourseReadinessItems } from './readiness-card/CourseReadinessItems';
import { CourseReadinessNotes } from './readiness-card/CourseReadinessNotes';

interface CourseReadinessCardProps {
    readiness: CourseReadiness;
    editable?: boolean;
    formAction?: (_prev: FormState, formData: FormData) => Promise<FormState>;
    uploadDocumentAction?: (
        prev: FormState,
        formData: FormData,
    ) => Promise<FormState>;
}

export const CourseReadinessCard = ({
    readiness,
    editable = false,
    formAction,
    uploadDocumentAction,
}: CourseReadinessCardProps) => (
    <Card>
        <CardHeader className="space-y-3">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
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
            <CourseReadinessItems items={readiness.items} />

            <CourseReadinessDocuments
                documents={readiness.documents}
                uploadDocumentAction={uploadDocumentAction}
            />

            <CourseReadinessNotes notes={readiness.notes} />

            {editable && formAction && (
                <CourseReadinessForm
                    readiness={readiness}
                    action={formAction}
                />
            )}
        </CardContent>
    </Card>
);
