import { notFound } from 'next/navigation';

import { FileText } from 'lucide-react';

import { EmptyState } from '@/components/EmptyState';
import { Heading } from '@/components/Heading';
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
import { isForbidden, queryOrForbidden } from '@/server';
import { schoolsApiPaths } from '@/server/api-paths/schools';

import {
    getSchoolAccessOrForbidden,
    isSchoolAreaDenied,
} from '../../lib/access';
import { SchoolAreaForbidden } from '../../shared/components/SchoolAreaForbidden';
import {
    canAccessSchoolWideDocuments,
    canAccessStudentOperations,
} from '../../shared/lib/school-area-navigation';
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

export const metadata = privatePageMetadata(
    'Zgłoszenia do starosty',
    'Dokumenty wymagane art. 27 ustawy: lista uczestników z terminem pierwszych zajęć oraz roczne sprawozdanie o przeprowadzonych kursach.',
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
                titleAs="h2"
                schoolSlug={slug}
                denied={access.requirement}
            />
        );
    }

    // The two endpoints below gate at `students:manage`, not the `students:view`
    // this page requires. Asking the same question here turns their 403 into a
    // sentence: the fetch layer nulls a 403 and the page then said not found.
    if (!canAccessStudentOperations(access.schoolDetails)) {
        return (
            <SchoolAreaForbidden
                titleAs="h2"
                schoolSlug={slug}
                denied="tab:operations:authority-reports"
            />
        );
    }
    // Both reports go to the authority for the whole centre, so the
    // backend refuses a reach narrower than the school with the reason named;
    // the page asks the same question first and keeps that 403 as a denial.
    if (!canAccessSchoolWideDocuments(access.schoolDetails)) {
        return (
            <SchoolAreaForbidden
                titleAs="h2"
                schoolSlug={slug}
                denied="tab:operations:school-wide"
            />
        );
    }

    const [participants, annual] = await Promise.all([
        queryOrForbidden(
            schoolsApiPaths.membershipAuthorityParticipantsReport.format({
                schoolSlug: slug,
            }),
            rawAuthorityParticipantsReportSchema,
            { nullableStatuses: [404] },
        ),
        queryOrForbidden(
            schoolsApiPaths.membershipAuthorityAnnualReport.format({
                schoolSlug: slug,
            }),
            rawAuthorityAnnualReportSchema,
            { nullableStatuses: [404] },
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
                            description="Zgłoszenie obejmuje kursantów z aktywnym kursem, więc wypełni się, gdy szkoła zapisze pierwszego kursanta."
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

                    <p className="text-muted-foreground text-xs">
                        {annual.reportVersion}
                    </p>
                </CardContent>
            </Card>
        </div>
    );
};

export default SchoolAuthorityReportsPage;
