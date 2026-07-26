import { notFound } from 'next/navigation';

import { FileText } from 'lucide-react';

import { EmptyState } from '@/components/EmptyState';
import { DateTime } from '@/components/time/DateTime';

import { privatePageMetadata } from '@/lib/seo/metadata';
import { query } from '@/server';
import { schoolsApiPaths } from '@/server/api-paths/schools';

import { canAccessOperationsHub } from '../../_shared/lib/schoolAreaNavigation';
import { getSchoolAccessOrNotFound } from '../../lib/access';
import { AuthorityReportPrintButton } from './AuthorityReportPrintButton';
import { AUTHORITY_REPORT_PRINT_STYLES } from './authority-report-print-styles';
import {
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
    const { schoolDetails } = await getSchoolAccessOrNotFound(slug, {
        requireCapabilitiesAny: ['students:view'],
    });
    if (!canAccessOperationsHub(schoolDetails)) notFound();

    const [participants, exams] = await Promise.all([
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
    ]);
    if (!participants || !exams) notFound();

    return (
        <div className="space-y-6">
            <style>{AUTHORITY_REPORT_PRINT_STYLES}</style>

            <div
                data-authority-report-chrome
                className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between"
            >
                <div className="space-y-1">
                    <h2 className="text-lg font-bold">
                        Zgłoszenia do starosty
                    </h2>
                    <p className="text-muted-foreground text-sm">
                        Dokumenty do samodzielnego złożenia. Produkt ich nie
                        wysyła — przygotowuje treść wymaganą art. 27 ustawy.
                    </p>
                </div>
                <AuthorityReportPrintButton />
            </div>

            <article
                data-authority-report-root
                className="bg-card space-y-4 rounded-sm border p-4"
            >
                <header className="space-y-1">
                    <h3 className="font-bold">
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
                    <table className="w-full border-collapse text-sm">
                        <caption className="sr-only">
                            Uczestnicy kursu zgłaszani staroście
                        </caption>
                        <thead>
                            <tr>
                                <th
                                    scope="col"
                                    className="border p-2 text-left"
                                >
                                    Uczestnik
                                </th>
                                <th
                                    scope="col"
                                    className="border p-2 text-left"
                                >
                                    Kategoria
                                </th>
                                <th
                                    scope="col"
                                    className="border p-2 text-left"
                                >
                                    Rozpoczęcie kursu
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            {participants.participants.map((participant) => (
                                <tr key={participant.enrollmentUuid}>
                                    <td className="border p-2">
                                        {participant.fullName}
                                    </td>
                                    <td className="border p-2">
                                        {participant.category}
                                    </td>
                                    <td className="border p-2">
                                        {participant.startedAt ? (
                                            <DateTime
                                                date={participant.startedAt}
                                                format="date"
                                            />
                                        ) : (
                                            '—'
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}

                <p className="text-muted-foreground text-xs">
                    {participants.reportVersion}
                </p>
            </article>

            <article
                data-authority-report-root
                className="bg-card space-y-4 rounded-sm border p-4"
            >
                <header className="space-y-1">
                    <h3 className="font-bold">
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
                    <table className="w-full border-collapse text-sm">
                        <caption className="sr-only">
                            Egzaminy wewnętrzne zgłaszane staroście
                        </caption>
                        <thead>
                            <tr>
                                <th
                                    scope="col"
                                    className="border p-2 text-left"
                                >
                                    Kursant
                                </th>
                                <th
                                    scope="col"
                                    className="border p-2 text-left"
                                >
                                    Kategoria
                                </th>
                                <th
                                    scope="col"
                                    className="border p-2 text-left"
                                >
                                    Termin
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            {exams.exams.map((exam) => (
                                <tr key={exam.examUuid}>
                                    <td className="border p-2">
                                        {exam.fullName}
                                    </td>
                                    <td className="border p-2">
                                        {exam.category}
                                    </td>
                                    <td className="border p-2">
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
                )}
            </article>
        </div>
    );
};

export default SchoolAuthorityReportsPage;
