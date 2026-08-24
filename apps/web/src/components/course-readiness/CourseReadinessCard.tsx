import { ClipboardCheck } from 'lucide-react';

import { IconText } from '@/components/IconText';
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
    viewerIsLearner?: boolean;
    formAction?: (_prev: FormState, formData: FormData) => Promise<FormState>;
    uploadDocumentAction?: (
        prev: FormState,
        formData: FormData,
    ) => Promise<FormState>;
}

export const CourseReadinessCard = ({
    readiness,
    editable = false,
    viewerIsLearner = true,
    formAction,
    uploadDocumentAction,
}: CourseReadinessCardProps) => (
    <Card>
        <CardHeader className="space-y-3">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-1">
                    <IconText icon={ClipboardCheck} iconTone="default">
                        <CardTitle>Wymagania formalne</CardTitle>
                    </IconText>
                    {/* The same card serves the learner and the office. Who it
                        addresses depends on who is looking (viewerIsLearner),
                        not on whether they may edit it (editable): a
                        view-only instructor is still staff, not the
                        learner. */}
                    <p className="text-muted-foreground text-sm">
                        {viewerIsLearner
                            ? 'Lista pokazuje, czego brakuje Ci do egzaminu i co szkoła już potwierdziła.'
                            : 'Lista pokazuje, czego kursantowi brakuje do egzaminu i co szkoła już potwierdziła.'}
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
