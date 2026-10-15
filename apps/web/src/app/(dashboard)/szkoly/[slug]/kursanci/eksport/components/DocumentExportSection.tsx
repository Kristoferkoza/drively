import { FileStack } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';
import { EmptyState } from '@/components/EmptyState';
import { Heading } from '@/components/Heading';
import { NoticeBox } from '@/components/NoticeBox';
import { Card, CardContent } from '@/components/ui/card';

import { formatDate } from '@/lib/formatters/date';
import { isForbidden, type Forbidden } from '@/server';
import { formatCountPl } from '@/utils/pluralize-pl';

import { AreaDenialState } from '../../../shared/components/AreaDenialState';
import { ArchiveDownloadButton } from '../../components/ArchiveDownloadButton';
import type { DocumentBulkExport } from '../../lib/schemas/document-bulk-export';
import { DocumentExportFilters } from './DocumentExportFilters';

interface DocumentExportSectionProps {
    exportData: DocumentBulkExport | Forbidden | null;
    isFullExport: boolean;
    downloadHref: string;
}

const formatCourses = (count: number) =>
    formatCountPl(count, { one: 'kurs', few: 'kursy', many: 'kursów' });

// "w 2 kursach", not "w 2 kursy": after the preposition the noun takes the
// locative, and the nominative forms above read as a grammar mistake there.
const formatCoursesLocative = (count: number) =>
    formatCountPl(count, {
        one: 'kursie',
        few: 'kursach',
        many: 'kursach',
    });

const LIMIT_REASON_ID = 'document-export-limit-reason';

const formatDocuments = (count: number) =>
    formatCountPl(count, {
        one: 'dokument',
        few: 'dokumenty',
        many: 'dokumentów',
    });

export const DocumentExportSection = ({
    exportData,
    isFullExport,
    downloadHref,
}: DocumentExportSectionProps) => {
    // A missing permission is a real answer, not an empty result.
    if (isForbidden(exportData)) {
        return <AreaDenialState denied="section:document-export" />;
    }

    const isOverLimit =
        exportData !== null &&
        exportData.courseCount > exportData.maxDownloadCourses;

    return (
        <>
            <DashboardHeader
                titleAs="h2"
                title="Eksport dokumentów"
                description="Zbierz dokumenty końcowe wielu kursów naraz. Najpierw zobacz, ile ich będzie i czego brakuje, dopiero potem pobierz komplet."
            />

            <DocumentExportFilters
                canShowFullList={
                    !isFullExport && (exportData?.documentCount ?? 0) > 0
                }
            />

            {!exportData ? (
                <EmptyState
                    icon={FileStack}
                    title="Nie udało się przygotować zestawienia"
                    description="Spróbuj zawęzić zakres dat albo odśwież stronę."
                />
            ) : (
                <>
                    <Card>
                        <CardContent className="space-y-3 p-6">
                            <p className="text-foreground text-lg font-bold">
                                {formatDocuments(exportData.documentCount)} w{' '}
                                {formatCoursesLocative(exportData.courseCount)}
                            </p>
                            <p className="text-muted-foreground text-sm">
                                Jedno pobranie obejmuje najwyżej{' '}
                                {formatCourses(exportData.maxDownloadCourses)}.
                                Nazwa pliku: {exportData.fileName}.zip
                            </p>
                            {exportData.courseCount > 0 && (
                                <ArchiveDownloadButton
                                    href={downloadHref}
                                    label="Pobierz komplet (ZIP)"
                                    pendingLabel="Przygotowujemy archiwum, to może potrwać do minuty"
                                    variant="default"
                                    size="default"
                                    disabled={isOverLimit}
                                    aria-describedby={
                                        isOverLimit
                                            ? LIMIT_REASON_ID
                                            : undefined
                                    }
                                />
                            )}
                            {isOverLimit && (
                                <NoticeBox
                                    id={LIMIT_REASON_ID}
                                    variant="info"
                                    title="Zawęź zakres dat, żeby pobrać komplet"
                                    description={`Ten zakres ma ${formatCourses(exportData.courseCount)}, a jedno pobranie obejmuje najwyżej ${formatCourses(exportData.maxDownloadCourses)}.`}
                                />
                            )}
                        </CardContent>
                    </Card>

                    {exportData.skippedCount > 0 && (
                        <Card>
                            <CardContent className="space-y-3 p-6">
                                <Heading level={2}>
                                    Pominięte:{' '}
                                    {formatCourses(exportData.skippedCount)}
                                </Heading>
                                <ul className="space-y-2 text-sm">
                                    {exportData.skipped.map((item) => (
                                        <li
                                            key={item.enrollmentUuid}
                                            className="border-border border-b pb-2 last:border-0 last:pb-0"
                                        >
                                            <span className="text-foreground font-bold">
                                                {item.studentName}
                                            </span>
                                            <span className="text-muted-foreground">
                                                {' '}
                                                {item.reason}
                                            </span>
                                        </li>
                                    ))}
                                </ul>
                            </CardContent>
                        </Card>
                    )}

                    {exportData.courseCount === 0 ? (
                        <EmptyState
                            icon={FileStack}
                            // A date range, not a filter: on a bare URL nobody set one.
                            title="Brak kursów do wyeksportowania w tym zakresie"
                            description="Zmień zakres dat albo obejmij zestawieniem także kursy jeszcze nieukończone."
                        />
                    ) : (
                        <Card>
                            <CardContent className="space-y-4 p-6">
                                {exportData.courses.map((course) => (
                                    <div
                                        key={course.enrollmentUuid}
                                        className="border-border border-b pb-3 last:border-0 last:pb-0"
                                    >
                                        <p className="text-foreground font-bold">
                                            {course.studentName}
                                        </p>
                                        <p className="text-muted-foreground text-xs">
                                            {course.closedAt
                                                ? `Zamknięty ${formatDate(course.closedAt)}`
                                                : 'Kurs w toku'}{' '}
                                            ·{' '}
                                            {formatDocuments(
                                                course.documentCount,
                                            )}
                                        </p>
                                        {isFullExport && course.documents && (
                                            <ul className="text-muted-foreground mt-2 space-y-1 text-sm">
                                                {course.documents.map(
                                                    (document) => (
                                                        <li key={document.key}>
                                                            {document.title}
                                                        </li>
                                                    ),
                                                )}
                                            </ul>
                                        )}
                                    </div>
                                ))}
                            </CardContent>
                        </Card>
                    )}
                </>
            )}
        </>
    );
};
