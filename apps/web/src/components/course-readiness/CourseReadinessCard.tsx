import type { ReactNode } from 'react';

import { ClipboardCheck } from 'lucide-react';

import { IconText } from '@/components/IconText';
import { DateTime } from '@/components/time/DateTime';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import { countReadinessProgress } from '@/lib/course-readiness/progress';
import type { CourseReadiness } from '@/lib/course-readiness/schemas';
import type { FormState } from '@/types/form-state';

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
    documentAction?: (
        document: CourseReadiness['documents'][number],
    ) => ReactNode;
}

export const CourseReadinessCard = ({
    readiness,
    editable = false,
    viewerIsLearner = true,
    formAction,
    documentAction,
}: CourseReadinessCardProps) => {
    const progress = countReadinessProgress(readiness.items);

    return (
        <Card>
            <CardHeader className="space-y-3">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="space-y-1">
                        <IconText icon={ClipboardCheck} iconTone="default">
                            <CardTitle>Wymagania formalne</CardTitle>
                        </IconText>
                        {/* Who the card addresses follows `viewerIsLearner`, not
                        `editable`: a view-only instructor is still staff. */}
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
                {progress.total > 0 && (
                    <p className="text-sm font-bold tabular-nums">
                        Spełnione: {progress.done} z {progress.total}
                    </p>
                )}
                {readiness.updatedAt && (
                    <p className="text-muted-foreground text-xs">
                        Ostatnia aktualizacja:{' '}
                        <DateTime
                            date={readiness.updatedAt}
                            format="datetime"
                        />
                    </p>
                )}
            </CardHeader>

            <CardContent className="space-y-5">
                <CourseReadinessDocuments
                    documents={readiness.documents}
                    documentAction={documentAction}
                    viewerIsLearner={viewerIsLearner}
                />

                <CourseReadinessItems items={readiness.items} />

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
};
