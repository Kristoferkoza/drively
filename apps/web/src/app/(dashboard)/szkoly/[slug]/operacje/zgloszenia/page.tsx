import { notFound } from 'next/navigation';

import { FileText } from 'lucide-react';

import { EmptyState } from '@/components/EmptyState';
import { DateTime } from '@/components/time/DateTime';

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

            <article
                data-authority-report-root
                className="bg-card space-y-4 rounded-lg border p-4"
            >
                <header className="space-y-1">
                    <h3 className="font-heading font-bold">
                        Lista uczestników i termin pierwszych zajęć
                    </h3>
                    <p className="text-muted-foreground text-xs">
                        {participants.legalBasis} · {participants.schoolName} ·
                        stan na{' '}
                        <DateTime
                            date={participants.generatedAt}
                            format="datetime"
                        />
                    </p>
                </header>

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
                    />
                ) : (
                    <div className="overflow-x-auto">
                        <table className="border-border w-full border-collapse overflow-hidden rounded-lg border text-sm tabular-nums">
                            <caption className="sr-only">
                                Uczestnicy kursu zgłaszani staroście
                            </caption>
                            <thead>
                                <tr>
                                    <th
                                        scope="col"
                                        className="border-border bg-table-header border-b px-3 py-2 text-left"
                                    >
                                        Uczestnik
                                    </th>
                                    <th
                                        scope="col"
                                        className="border-border bg-table-header border-b px-3 py-2 text-left"
                                    >
                                        Kategoria
                                    </th>
                                    <th
                                        scope="col"
                                        className="border-border bg-table-header border-b px-3 py-2 text-left"
                                    >
                                        Rozpoczęcie kursu
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                {participants.participants.map(
                                    (participant) => (
                                        <tr key={participant.enrollmentUuid}>
                                            <td className="border-border border-b px-3 py-2 align-top">
                                                {participant.fullName}
                                            </td>
                                            <td className="border-border border-b px-3 py-2 align-top">
                                                {participant.category}
                                            </td>
                                            <td className="border-border border-b px-3 py-2 align-top">
                                                {participant.startedAt ? (
                                                    <DateTime
                                                        date={
                                                            participant.startedAt
                                                        }
                                                        format="date"
                                                    />
                                                ) : (
                                                    '—'
                                                )}
                                            </td>
                                        </tr>
                                    ),
                                )}
                            </tbody>
                        </table>
                    </div>
                )}

                <p className="text-muted-foreground text-xs">
                    {participants.reportVersion}
                </p>
            </article>

            <article
                data-authority-report-root
                className="bg-card space-y-4 rounded-lg border p-4"
            >
                <header className="space-y-1">
                    <h3 className="font-heading font-bold">
                        Terminy egzaminów wewnętrznych
                    </h3>
                    <p className="text-muted-foreground text-xs">
                        {exams.legalBasis} · zgłoszenie składa się na trzy dni
                        przed egzaminem
                    </p>
                </header>

                {exams.exams.length === 0 ? (
                    <EmptyState
                        icon={FileText}
                        title="Brak zaplanowanych egzaminów wewnętrznych"
                        description="Zgłoszenie obejmuje egzaminy z ustalonym terminem."
                        variant="inline"
                    />
                ) : (
                    <div className="overflow-x-auto">
                        <table className="border-border w-full border-collapse overflow-hidden rounded-lg border text-sm tabular-nums">
                            <caption className="sr-only">
                                Egzaminy wewnętrzne zgłaszane staroście
                            </caption>
                            <thead>
                                <tr>
                                    <th
                                        scope="col"
                                        className="border-border bg-table-header border-b px-3 py-2 text-left"
                                    >
                                        Kursant
                                    </th>
                                    <th
                                        scope="col"
                                        className="border-border bg-table-header border-b px-3 py-2 text-left"
                                    >
                                        Kategoria
                                    </th>
                                    <th
                                        scope="col"
                                        className="border-border bg-table-header border-b px-3 py-2 text-left"
                                    >
                                        Termin
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                {exams.exams.map((exam) => (
                                    <tr key={exam.examUuid}>
                                        <td className="border-border border-b px-3 py-2 align-top">
                                            {exam.fullName}
                                        </td>
                                        <td className="border-border border-b px-3 py-2 align-top">
                                            {exam.category}
                                        </td>
                                        <td className="border-border border-b px-3 py-2 align-top">
                                            {exam.scheduledAt ? (
                                                <DateTime
                                                    date={exam.scheduledAt}
                                                    format="datetime"
                                                />
                                            ) : (
                                                'nieustalony'
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </article>

            <article
                data-authority-report-root
                className="bg-card space-y-4 rounded-lg border p-4"
            >
                <header className="space-y-1">
                    <h3 className="font-heading font-bold">
                        Dane uczestników po zakończeniu kursu
                    </h3>
                    <p className="text-muted-foreground text-xs">
                        {completed.legalBasis} · zgłoszenie składa się w{' '}
                        {formatDaysPl(completed.reportingWindowDays)} od
                        zakończenia lub przerwania szkolenia
                    </p>
                </header>

                {completed.participants.length === 0 ? (
                    <EmptyState
                        icon={FileText}
                        title="Brak kursów zakończonych w ostatnich dniach"
                        description={`Zestawienie obejmuje kursy zamknięte w ciągu ostatnich ${completed.lookbackDays} dni.`}
                        variant="inline"
                    />
                ) : (
                    <div className="overflow-x-auto">
                        <table className="border-border w-full border-collapse overflow-hidden rounded-lg border text-sm tabular-nums">
                            <caption className="sr-only">
                                Uczestnicy zakończonych kursów zgłaszani
                                staroście
                            </caption>
                            <thead>
                                <tr>
                                    <th
                                        scope="col"
                                        className="border-border bg-table-header border-b px-3 py-2 text-left"
                                    >
                                        Uczestnik
                                    </th>
                                    <th
                                        scope="col"
                                        className="border-border bg-table-header border-b px-3 py-2 text-left"
                                    >
                                        Kategoria
                                    </th>
                                    <th
                                        scope="col"
                                        className="border-border bg-table-header border-b px-3 py-2 text-left"
                                    >
                                        Zakończenie
                                    </th>
                                    <th
                                        scope="col"
                                        className="border-border bg-table-header border-b px-3 py-2 text-left"
                                    >
                                        Termin zgłoszenia
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                {completed.participants.map((participant) => (
                                    <tr key={participant.enrollmentUuid}>
                                        <td className="border-border border-b px-3 py-2 align-top">
                                            {participant.fullName}
                                        </td>
                                        <td className="border-border border-b px-3 py-2 align-top">
                                            {participant.category}
                                        </td>
                                        <td className="border-border border-b px-3 py-2 align-top">
                                            <DateTime
                                                date={participant.closedAt}
                                                format="date"
                                            />
                                            <span className="text-muted-foreground block text-xs">
                                                {participant.closureReasonLabel}
                                            </span>
                                        </td>
                                        <td className="border-border border-b px-3 py-2 align-top">
                                            <DateTime
                                                date={
                                                    participant.reportingDeadline
                                                }
                                                format="date"
                                            />
                                            <span
                                                className={
                                                    participant.isOverdue
                                                        ? 'text-danger-text block text-xs font-bold'
                                                        : 'text-muted-foreground block text-xs'
                                                }
                                            >
                                                {participant.isOverdue
                                                    ? 'po terminie'
                                                    : participant.daysLeft === 0
                                                      ? 'termin mija dziś'
                                                      : `pozostało ${formatDaysPl(participant.daysLeft)}`}
                                            </span>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}

                <p className="text-muted-foreground text-xs">
                    {completed.reportVersion}
                </p>
            </article>

            <article
                data-authority-report-root
                className="bg-card space-y-4 rounded-lg border p-4"
            >
                <header className="space-y-1">
                    <h3 className="font-heading font-bold">
                        Roczne sprawozdanie o przeprowadzonych kursach
                    </h3>
                    <p className="text-muted-foreground text-xs">
                        {annual.legalBasis} · rok {annual.year} · termin
                        złożenia: {annual.deadline}
                    </p>
                </header>

                <p className="text-sm">
                    Rozpoczęte kursy: <strong>{annual.startedTotal}</strong> ·
                    zakończone: <strong>{annual.closedTotal}</strong>
                </p>

                {annual.categories.length === 0 ? (
                    <EmptyState
                        icon={FileText}
                        title="Brak kursów w tym roku"
                        description="Sprawozdanie obejmuje kursy rozpoczęte lub zakończone w wybranym roku."
                        variant="inline"
                    />
                ) : (
                    <div className="overflow-x-auto">
                        <table className="border-border w-full border-collapse overflow-hidden rounded-lg border text-sm tabular-nums">
                            <caption className="sr-only">
                                Kursy przeprowadzone w roku {annual.year}
                            </caption>
                            <thead>
                                <tr>
                                    <th
                                        scope="col"
                                        className="border-border bg-table-header border-b px-3 py-2 text-left"
                                    >
                                        Kategoria
                                    </th>
                                    <th
                                        scope="col"
                                        className="border-border bg-table-header border-b px-3 py-2 text-left"
                                    >
                                        Rozpoczęte
                                    </th>
                                    <th
                                        scope="col"
                                        className="border-border bg-table-header border-b px-3 py-2 text-left"
                                    >
                                        Zakończone
                                    </th>
                                    <th
                                        scope="col"
                                        className="border-border bg-table-header border-b px-3 py-2 text-left"
                                    >
                                        W tym ukończone
                                    </th>
                                    <th
                                        scope="col"
                                        className="border-border bg-table-header border-b px-3 py-2 text-left"
                                    >
                                        W tym przerwane
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                {annual.categories.map((row) => (
                                    <tr key={row.category}>
                                        <td className="border-border border-b px-3 py-2 align-top">
                                            kat. {row.category}
                                        </td>
                                        <td className="border-border border-b px-3 py-2 align-top">
                                            {row.startedCount}
                                        </td>
                                        <td className="border-border border-b px-3 py-2 align-top">
                                            {row.closedCount}
                                        </td>
                                        <td className="border-border border-b px-3 py-2 align-top">
                                            {row.completedCount}
                                        </td>
                                        <td className="border-border border-b px-3 py-2 align-top">
                                            {row.interruptedCount}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}

                <p className="text-muted-foreground text-xs">
                    {annual.reportVersion}
                </p>
            </article>
        </div>
    );
};

export default SchoolAuthorityReportsPage;
