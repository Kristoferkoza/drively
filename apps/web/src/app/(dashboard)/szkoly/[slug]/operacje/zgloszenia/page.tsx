import { notFound } from 'next/navigation';

import { FileText } from 'lucide-react';

import { EmptyState } from '@/components/EmptyState';
import { StaticTable } from '@/components/static-table';
import { DateTime } from '@/components/time/DateTime';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';

import { privatePageMetadata } from '@/lib/seo/metadata';
import { query } from '@/server';
import { schoolsApiPaths } from '@/server/api-paths/schools';
import { formatDaysPl } from '@/utils/pluralizePl';

import {
    getSchoolAccessOrForbidden,
    isSchoolAreaDenied,
} from '../../lib/access';
import { SchoolAreaForbidden } from '../../shared/components/SchoolAreaForbidden';
import { canAccessStudentOperations } from '../../shared/lib/schoolAreaNavigation';
import { AuthorityReportPrintButton } from './AuthorityReportPrintButton';
import {
    annualCategoryColumns,
    completedParticipantColumns,
    internalExamColumns,
    participantColumns,
} from './authority-report-columns';
import { AUTHORITY_REPORT_PRINT_STYLES } from './authority-report-print-styles';
import {
    rawAuthorityAnnualReportSchema,
    rawAuthorityCompletedParticipantsReportSchema,
    rawAuthorityInternalExamReportSchema,
    rawAuthorityParticipantsReportSchema,
} from './authority-report-schemas';

export const metadata = privatePageMetadata(
    'Zgłoszenia do starosty',
    'Dokumenty wymagane art. 27 ustawy: lista uczestników z terminem pierwszych zajęć oraz terminy egzaminów wewnętrznych.',
);

const SchoolAuthorityReportsPage = async ({
    params,
}: {
    params: Promise<{ slug: string }>;
}) => {
    const { slug } = await params;
    const access = await getSchoolAccessOrForbidden(slug, {
        requireCapabilitiesAny: ['students:view'],
    });
    if (isSchoolAreaDenied(access)) {
        return (
            <SchoolAreaForbidden
                schoolSlug={slug}
                denied={access.requirement}
            />
        );
    }

    // The four endpoints below gate at `students:manage`, not at the
    // `students:view` this page requires, because art. 27 obliges the manager
    // and the reports carry the whole roster. Asking the same question here is
    // what turns their 403 into a sentence: the fetch layer nulls a 403, and the
    // page then answered "Nie znaleziono strony" for a report that exists.
    if (!canAccessStudentOperations(access.schoolDetails)) {
        return (
            <SchoolAreaForbidden
                schoolSlug={slug}
                denied="tab:operations:authority-reports"
            />
        );
    }

    const [participants, exams, completed, annual] = await Promise.all([
        query(
            schoolsApiPaths.membershipAuthorityParticipantsReport.format({
                schoolSlug: slug,
            }),
            rawAuthorityParticipantsReportSchema,
            { nullableStatuses: [401, 403, 404] },
        ),
        query(
            schoolsApiPaths.membershipAuthorityInternalExamReport.format({
                schoolSlug: slug,
            }),
            rawAuthorityInternalExamReportSchema,
            { nullableStatuses: [401, 403, 404] },
        ),
        query(
            schoolsApiPaths.membershipAuthorityCompletedParticipantsReport.format(
                { schoolSlug: slug },
            ),
            rawAuthorityCompletedParticipantsReportSchema,
            { nullableStatuses: [401, 403, 404] },
        ),
        query(
            schoolsApiPaths.membershipAuthorityAnnualReport.format({
                schoolSlug: slug,
            }),
            rawAuthorityAnnualReportSchema,
            { nullableStatuses: [401, 403, 404] },
        ),
    ]);
    if (!participants || !exams || !completed || !annual) notFound();

    return (
        <div className="space-y-6" data-authority-report-document>
            <style>{AUTHORITY_REPORT_PRINT_STYLES}</style>

            <div
                data-authority-report-chrome
                className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between"
            >
                <div className="space-y-1">
                    <h2 className="font-heading text-lg font-bold">
                        Zgłoszenia do starosty
                    </h2>
                    <p className="text-muted-foreground text-sm">
                        Dokumenty do samodzielnego złożenia. Produkt ich nie
                        wysyła, przygotowuje treść wymaganą art. 27 ustawy.
                    </p>
                </div>
                <AuthorityReportPrintButton />
            </div>

            <Card data-authority-report-root>
                <CardHeader>
                    <CardTitle as="h3">
                        Lista uczestników i termin pierwszych zajęć
                    </CardTitle>
                    <CardDescription className="text-xs">
                        {participants.legalBasis} · {participants.schoolName} ·
                        stan na{' '}
                        <DateTime
                            date={participants.generatedAt}
                            format="datetime"
                        />
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    <p className="text-sm">
                        {participants.firstSession ? (
                            <>
                                Pierwsze zajęcia:{' '}
                                <DateTime
                                    date={participants.firstSession.startsAt}
                                    format="datetime"
                                />
                                {' · '}
                                {participants.firstSession.location}
                                {' · '}
                                {participants.firstSession.topic}
                            </>
                        ) : (
                            'Termin pierwszych zajęć: nie zaplanowano jeszcze zajęć teoretycznych.'
                        )}
                    </p>

                    {participants.participants.length === 0 ? (
                        <EmptyState
                            icon={FileText}
                            title="Brak aktywnych kursantów"
                            description="Zgłoszenie obejmuje kursantów z aktywnym kursem."
                            variant="inline"
                            titleAs="p"
                        />
                    ) : (
                        <StaticTable
                            data={participants.participants}
                            columns={participantColumns}
                            caption="Uczestnicy kursu zgłaszani staroście"
                            getRowKey={(participant) =>
                                participant.enrollmentUuid
                            }
                            classNames={{ table: 'tabular-nums' }}
                        />
                    )}

                    <p className="text-muted-foreground text-xs">
                        {participants.reportVersion}
                    </p>
                </CardContent>
            </Card>

            <Card data-authority-report-root>
                <CardHeader>
                    <CardTitle as="h3">
                        Terminy egzaminów wewnętrznych
                    </CardTitle>
                    <CardDescription className="text-xs">
                        {exams.legalBasis} · zgłoszenie składa się na trzy dni
                        przed egzaminem
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    {exams.exams.length === 0 ? (
                        <EmptyState
                            icon={FileText}
                            title="Brak zaplanowanych egzaminów wewnętrznych"
                            description="Zgłoszenie obejmuje egzaminy z ustalonym terminem."
                            variant="inline"
                            titleAs="p"
                        />
                    ) : (
                        <StaticTable
                            data={exams.exams}
                            columns={internalExamColumns}
                            caption="Egzaminy wewnętrzne zgłaszane staroście"
                            getRowKey={(exam) => exam.examUuid}
                            classNames={{ table: 'tabular-nums' }}
                        />
                    )}

                    <p className="text-muted-foreground text-xs">
                        {exams.reportVersion}
                    </p>
                </CardContent>
            </Card>

            <Card data-authority-report-root>
                <CardHeader>
                    <CardTitle as="h3">
                        Dane uczestników po zakończeniu kursu
                    </CardTitle>
                    <CardDescription className="text-xs">
                        {completed.legalBasis} · zgłoszenie składa się w{' '}
                        {formatDaysPl(completed.reportingWindowDays)} od
                        zakończenia lub przerwania szkolenia
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    {completed.participants.length === 0 ? (
                        <EmptyState
                            icon={FileText}
                            title="Brak kursów zakończonych w ostatnich dniach"
                            description={`Zestawienie obejmuje kursy zamknięte w ciągu ostatnich ${completed.lookbackDays} dni.`}
                            variant="inline"
                            titleAs="p"
                        />
                    ) : (
                        <StaticTable
                            data={completed.participants}
                            columns={completedParticipantColumns}
                            caption="Uczestnicy zakończonych kursów zgłaszani staroście"
                            getRowKey={(participant) =>
                                participant.enrollmentUuid
                            }
                            classNames={{ table: 'tabular-nums' }}
                        />
                    )}

                    <p className="text-muted-foreground text-xs">
                        {completed.reportVersion}
                    </p>
                </CardContent>
            </Card>

            <Card data-authority-report-root>
                <CardHeader>
                    <CardTitle as="h3">
                        Roczne sprawozdanie o przeprowadzonych kursach
                    </CardTitle>
                    <CardDescription className="text-xs">
                        {annual.legalBasis} · rok {annual.year} · termin
                        złożenia: {annual.deadline}
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    <p className="text-sm">
                        Rozpoczęte kursy: <strong>{annual.startedTotal}</strong>{' '}
                        · zakończone: <strong>{annual.closedTotal}</strong>
                    </p>

                    {annual.categories.length === 0 ? (
                        <EmptyState
                            icon={FileText}
                            title="Brak kursów w tym roku"
                            description="Sprawozdanie obejmuje kursy rozpoczęte lub zakończone w wybranym roku."
                            variant="inline"
                            titleAs="p"
                        />
                    ) : (
                        <StaticTable
                            data={annual.categories}
                            columns={annualCategoryColumns}
                            caption={`Kursy przeprowadzone w roku ${annual.year}`}
                            getRowKey={(row) => row.category}
                            classNames={{ table: 'tabular-nums' }}
                        />
                    )}

                    <p className="text-muted-foreground text-xs">
                        {annual.reportVersion}
                    </p>
                </CardContent>
            </Card>
        </div>
    );
};

export default SchoolAuthorityReportsPage;
