import { notFound } from 'next/navigation';

import { FileText } from 'lucide-react';

import { EmptyState } from '@/components/EmptyState';
import { Heading } from '@/components/Heading';
import { NoticeBox } from '@/components/NoticeBox';
import { StaticTable } from '@/components/static-table';
import { DateTime } from '@/components/time/DateTime';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';

import { BRAND_NAME } from '@/lib/brand';
import { formatDate } from '@/lib/formatters/date';
import { toUtcDate } from '@/lib/lesson/available-slots';
import { privatePageMetadata } from '@/lib/seo/metadata';
import { isForbidden, queryOrForbidden } from '@/server';
import { schoolsApiPaths } from '@/server/api-paths/schools';
import { pluralizePl } from '@/utils/pluralize-pl';

import { getStudentOperationsAccess } from '../../lib/student-operations-access';
import { SchoolAreaForbidden } from '../../shared/components/SchoolAreaForbidden';
import { AuthorityAnnualYearSelect } from './AuthorityAnnualYearSelect';
import { AuthorityReportIntakeFilter } from './AuthorityReportIntakeFilter';
import { AuthorityReportPrintButton } from './AuthorityReportPrintButton';
import {
    annualCategoryColumns,
    participantColumns,
} from './authority-report-columns';
import { AUTHORITY_REPORT_PRINT_STYLES } from './authority-report-print-styles';
import {
    rawAuthorityAnnualReportSchema,
    rawAuthorityParticipantsReportSchema,
} from './authority-report-schemas';
import { loadAuthorityReportSearchParams } from './lib/searchParams';

export const metadata = privatePageMetadata(
    'Zgłoszenia do starosty',
    'Dokumenty wymagane art. 27 ustawy: lista uczestników z terminem pierwszych zajęć oraz roczne sprawozdanie o przeprowadzonych kursach.',
);

const SchoolAuthorityReportsPage = async ({
    params,
    searchParams,
}: {
    params: Promise<{ slug: string }>;
    searchParams: Promise<Record<string, string | string[] | undefined>>;
}) => {
    const { slug } = await params;
    const { naborOd, naborDo, rok } =
        await loadAuthorityReportSearchParams(searchParams);
    // The API refuses a day off the calendar or outside 1900-2100; a hand-edited address gets the warning, not a 400.
    const asReportDay = (value: string) =>
        toUtcDate(value) && value >= '1900-01-01' && value <= '2100-12-31'
            ? value
            : undefined;
    const intakeFrom = asReportDay(naborOd);
    // ISO days compare as text; an end before the start is left to the one-day default.
    const intakeTo =
        intakeFrom && asReportDay(naborDo) && naborDo >= intakeFrom
            ? naborDo
            : undefined;
    const { access, denial } = await getStudentOperationsAccess(
        slug,
        'tab:operations:authority-reports',
        { schoolWide: true },
    );
    if (!access) return denial;

    const [participants, annual] = await Promise.all([
        queryOrForbidden(
            schoolsApiPaths.membershipAuthorityParticipantsReport.format({
                schoolSlug: slug,
            }),
            rawAuthorityParticipantsReportSchema,
            {
                params: { intakeFrom, intakeTo },
                nullableStatuses: [404],
            },
        ),
        queryOrForbidden(
            schoolsApiPaths.membershipAuthorityAnnualReport.format({
                schoolSlug: slug,
            }),
            rawAuthorityAnnualReportSchema,
            { params: { year: rok }, nullableStatuses: [404] },
        ),
    ]);
    if (isForbidden(participants) || isForbidden(annual)) {
        return (
            <SchoolAreaForbidden
                titleAs="h2"
                schoolSlug={slug}
                denied="tab:operations:school-wide"
            />
        );
    }
    if (!participants || !annual) notFound();

    return (
        <div className="space-y-6" data-authority-report-document>
            <style>{AUTHORITY_REPORT_PRINT_STYLES}</style>

            <div
                data-authority-report-chrome
                className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between"
            >
                <div className="space-y-1">
                    <Heading level={2}>Zgłoszenia do starosty</Heading>
                    <p className="text-muted-foreground text-sm">
                        Dokumenty do samodzielnego złożenia. {BRAND_NAME} nie
                        wysyła ich do starosty, tylko przygotowuje treść
                        wymaganą art. 27 ustawy.
                    </p>
                </div>
                <AuthorityReportPrintButton />
            </div>

            <div data-authority-report-chrome>
                <AuthorityReportIntakeFilter />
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
                    {/* Art. 27 ust. 1 pkt 1 names one course: a list without its intake cannot be filed, on screen or on paper. */}
                    {participants.intakeFrom ? (
                        <p className="text-sm">
                            Nabór od{' '}
                            <strong>
                                {formatDate(participants.intakeFrom)}
                            </strong>
                            {participants.intakeTo ? (
                                <>
                                    {' '}
                                    do{' '}
                                    <strong>
                                        {formatDate(participants.intakeTo)}
                                    </strong>
                                </>
                            ) : null}{' '}
                            · {participants.participantCount}{' '}
                            {pluralizePl(participants.participantCount, {
                                one: 'osoba',
                                few: 'osoby',
                                many: 'osób',
                            })}
                        </p>
                    ) : (
                        <NoticeBox
                            variant="warning"
                            title="Wybierz początek naboru"
                            description="Bez daty lista obejmuje wszystkich kursantów z aktywnym kursem i najbliższe zajęcia od dziś, więc w tej postaci nie nadaje się do złożenia staroście."
                        />
                    )}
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
                            title={
                                participants.intakeFrom
                                    ? 'Brak kursantów w tym naborze'
                                    : 'Brak aktywnych kursantów'
                            }
                            description={
                                participants.intakeFrom
                                    ? 'Zgłoszenie obejmuje kursantów z aktywnym kursem rozpoczętym w wybranych dniach. Sprawdź początek naboru i dzień, do którego trwał.'
                                    : 'Zgłoszenie obejmuje kursantów z aktywnym kursem, więc wypełni się, gdy szkoła zapisze pierwszego kursanta.'
                            }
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

                    {/* Printed only: the template line belongs to the paper, on screen it read as an internal note. */}
                    <p className="text-muted-foreground hidden text-xs print:block">
                        {participants.reportVersion}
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
                        złożenia: {formatDate(annual.deadline)}
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div data-authority-report-chrome>
                        <AuthorityAnnualYearSelect
                            year={annual.year}
                            availableYears={annual.availableYears}
                        />
                    </div>
                    <p className="text-sm">
                        Rozpoczęte kursy: <strong>{annual.startedTotal}</strong>{' '}
                        · zakończone: <strong>{annual.closedTotal}</strong>
                    </p>

                    {annual.categories.length === 0 ? (
                        <EmptyState
                            icon={FileText}
                            title="Brak kursów w tym roku"
                            description="Sprawozdanie obejmuje kursy rozpoczęte lub zakończone w wybranym roku, więc wypełni się, gdy w tym roku ruszy albo zakończy się pierwszy kurs."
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

                    {/* Printed only: the template line belongs to the paper, on screen it read as an internal note. */}
                    <p className="text-muted-foreground hidden text-xs print:block">
                        {annual.reportVersion}
                    </p>
                </CardContent>
            </Card>
        </div>
    );
};

export default SchoolAuthorityReportsPage;
