import Link from 'next/link';

import { FileQuestion, Printer } from 'lucide-react';

import { EmptyState, EmptyStateAction } from '@/components/EmptyState';
import { Heading } from '@/components/Heading';
import { Button } from '@/components/ui/button';

import { formatDate, formatHourMinute } from '@/lib/formatters/date';
import { schoolRoutes } from '@/lib/routes';
import { privatePageMetadata } from '@/lib/seo/metadata';
import { isForbidden } from '@/server';

import {
    getSchoolLessonDocumentation,
    getSchoolLessonDocumentationAmendments,
    getSchoolLessonDocumentationAuditLog,
} from '../../../lib/api/lesson-documentation';
import { AreaDenialState } from '../../../shared/components/AreaDenialState';
import {
    readLessonReturnParam,
    resolveLessonReturnHref,
    withLessonReturn,
} from '../../lib/lesson-return';
import {
    LessonDocumentationAmendmentsSection,
    LessonDocumentationAuditLogPanel,
    PermissionSummary,
} from '../../nadchodzace/components/lesson-documentation';

export const metadata = privatePageMetadata(
    'Dokumentacja jazdy',
    'Historia zmian, korekty wpisu oficjalnego oraz wydruk dokumentacji lekcji.',
);

interface LessonDocumentationPageProps {
    params: Promise<{ slug: string; lessonUuid: string }>;
    searchParams: Promise<Record<string, string | string[] | undefined>>;
}

// The window opened from the list keeps the daily work: reading the entry,
// signing it, editing it. What lives here is what somebody does once and wants
// an address for: the history, the corrections and the printout.
const LessonDocumentationPage = async ({
    params,
    searchParams,
}: LessonDocumentationPageProps) => {
    const { slug, lessonUuid } = await params;
    const backHref = resolveLessonReturnHref(
        slug,
        readLessonReturnParam(await searchParams),
    );

    const documentation = await getSchoolLessonDocumentation(slug, lessonUuid);

    if (!documentation) {
        return (
            <main className="mx-auto max-w-3xl space-y-4 p-4 sm:p-6">
                <EmptyState
                    icon={FileQuestion}
                    title="Nie ma takiej dokumentacji"
                    description="Ta lekcja nie ma wpisu dokumentacji albo nie należy do tej szkoły."
                    action={
                        <EmptyStateAction href={backHref} variant="outline">
                            Wróć do lekcji
                        </EmptyStateAction>
                    }
                />
            </main>
        );
    }

    const [auditLog, amendments] = await Promise.all([
        getSchoolLessonDocumentationAuditLog(slug, lessonUuid),
        getSchoolLessonDocumentationAmendments(slug, lessonUuid),
    ]);

    return (
        <main className="mx-auto max-w-4xl space-y-6 p-4 sm:p-6">
            <div className="space-y-2">
                <Heading level={1} size="lg">
                    Dokumentacja lekcji
                </Heading>
                <p className="text-muted-foreground text-sm">
                    {documentation.lesson.studentName} ·{' '}
                    {formatDate(documentation.lesson.date)} ·{' '}
                    {formatHourMinute(documentation.lesson.startTime)}-
                    {formatHourMinute(documentation.lesson.endTime)} · Kat.{' '}
                    {documentation.lesson.category}
                </p>
            </div>

            <div className="flex flex-wrap gap-2">
                <Button asChild variant="outline">
                    <Link href={backHref}>Wróć do lekcji</Link>
                </Button>
                {documentation.permissions.canExportOfficialEntry && (
                    <Button asChild icon={Printer}>
                        <Link
                            href={withLessonReturn(
                                schoolRoutes.lessonDocumentationPrint.format({
                                    schoolSlug: slug,
                                    lessonUuid,
                                }),
                                backHref,
                            )}
                        >
                            Otwórz widok wydruku
                        </Link>
                    </Button>
                )}
            </div>

            {!isForbidden(auditLog) && (
                <PermissionSummary documentation={documentation} />
            )}

            {isForbidden(auditLog) ? (
                <AreaDenialState denied="section:lesson-documentation-history" />
            ) : (
                <LessonDocumentationAuditLogPanel
                    auditLog={auditLog}
                    pending={false}
                    errorMessage=""
                />
            )}

            {isForbidden(amendments) ? (
                <AreaDenialState denied="section:lesson-documentation-amendments" />
            ) : (
                <LessonDocumentationAmendmentsSection
                    schoolSlug={slug}
                    lessonUuid={lessonUuid}
                    amendments={amendments}
                    officialEntry={documentation.officialEntry}
                    canRequest={
                        documentation.permissions.canCorrectOfficialEntry
                    }
                />
            )}
        </main>
    );
};

export default LessonDocumentationPage;
