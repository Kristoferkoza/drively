import Link from 'next/link';
import { notFound } from 'next/navigation';

import { BookOpen } from 'lucide-react';

import { EmptyState } from '@/components/EmptyState';
import { DateTime } from '@/components/time/DateTime';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

import { privatePageMetadata } from '@/lib/seo/metadata';
import { query } from '@/server';
import { schoolsApiPaths } from '@/server/api-paths/schools';

import { SchoolAreaForbidden } from '../../_shared/components/SchoolAreaForbidden';
import { canAccessStudentOperations } from '../../_shared/lib/schoolAreaNavigation';
import { getSchoolAccessOrNotFound } from '../../lib/access';
import { AuthorityReportPrintButton } from '../zgloszenia/AuthorityReportPrintButton';
import { AUTHORITY_REPORT_PRINT_STYLES } from '../zgloszenia/authority-report-print-styles';
import { rawTrainingRegisterSchema } from './training-register-schemas';

export const metadata = privatePageMetadata(
    'Książka ewidencji osób szkolonych',
    'Rejestr osób szkolonych wymagany § 6 rozporządzenia, uzupełniany o godziny i datę po zakończeniu lub przerwaniu szkolenia.',
);

const SchoolTrainingRegisterPage = async ({
    params,
    searchParams,
}: {
    params: Promise<{ slug: string }>;
    searchParams: Promise<{ rok?: string }>;
}) => {
    const { slug } = await params;
    const { rok } = await searchParams;
    const { schoolDetails } = await getSchoolAccessOrNotFound(slug, {
        requireCapabilitiesAny: ['students:view'],
    });
    if (!canAccessStudentOperations(schoolDetails)) {
        return (
            <SchoolAreaForbidden
                schoolSlug={slug}
                title="Książka ewidencji jest poza Twoim zakresem"
                description="Rejestr obejmuje wszystkie osoby szkolone w szkole, więc prowadzi go biuro. Poproś właściciela o uprawnienie „Kursanci: zarządzanie”, jeśli masz go prowadzić."
            />
        );
    }

    const register = await query(
        schoolsApiPaths.membershipTrainingRegister.format({ schoolSlug: slug }),
        rawTrainingRegisterSchema,
        {
            nullableStatuses: [401, 403, 404],
            params: rok ? { rok } : undefined,
        },
    );
    if (!register) notFound();

    const basePath = `/szkoly/${slug}/operacje/ksiazka-ewidencji`;

    return (
        <div className="space-y-6" data-authority-report-document>
            <style>{AUTHORITY_REPORT_PRINT_STYLES}</style>

            <div
                data-authority-report-chrome
                className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between"
            >
                <div className="space-y-1">
                    <h2 className="font-heading text-lg font-bold">
                        Książka ewidencji osób szkolonych
                    </h2>
                    <p className="text-muted-foreground text-sm">
                        Rejestr prowadzony przez szkołę. Wpis uzupełnia się sam,
                        gdy zamkniesz kurs kursanta — godziny i data pochodzą z
                        chwili zamknięcia.
                    </p>
                </div>
                <AuthorityReportPrintButton />
            </div>

            {register.availableYears.length > 1 && (
                <nav
                    data-authority-report-chrome
                    aria-label="Rocznik książki ewidencji"
                    className="flex flex-wrap gap-2"
                >
                    <Button
                        asChild
                        size="sm"
                        variant={register.year === null ? 'default' : 'outline'}
                    >
                        <Link
                            href={basePath}
                            aria-current={
                                register.year === null ? 'page' : undefined
                            }
                        >
                            Wszystkie roczniki
                        </Link>
                    </Button>
                    {register.availableYears.map((year) => (
                        <Button
                            key={year}
                            asChild
                            size="sm"
                            variant={
                                register.year === year ? 'default' : 'outline'
                            }
                        >
                            <Link
                                href={`${basePath}?rok=${year}`}
                                aria-current={
                                    register.year === year ? 'page' : undefined
                                }
                            >
                                {year}
                            </Link>
                        </Button>
                    ))}
                </nav>
            )}

            <article
                data-authority-report-root
                className="bg-card space-y-4 rounded-lg border p-4"
            >
                <header className="space-y-1">
                    <h3 className="font-heading font-bold">
                        {register.schoolName}
                        {register.year ? ` · rocznik ${register.year}` : ''}
                    </h3>
                    <p className="text-muted-foreground text-xs">
                        {register.legalBasis}
                    </p>
                    <p className="text-muted-foreground text-xs">
                        Wpisów: {register.summary.totalCount} · zamkniętych:{' '}
                        {register.summary.closedCount} · w trakcie:{' '}
                        {register.summary.openCount}
                    </p>
                </header>

                {register.entries.length === 0 ? (
                    <EmptyState
                        icon={BookOpen}
                        title="Brak wpisów w książce ewidencji"
                        description="Wpis powstaje z chwilą zapisania kursanta na kurs."
                        variant="inline"
                    />
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full border-collapse text-sm tabular-nums">
                            <caption className="sr-only">
                                Osoby szkolone w szkole {register.schoolName}
                            </caption>
                            <thead>
                                <tr>
                                    <th
                                        scope="col"
                                        className="border p-2 text-left"
                                    >
                                        Lp.
                                    </th>
                                    <th
                                        scope="col"
                                        className="border p-2 text-left"
                                    >
                                        Osoba szkolona
                                    </th>
                                    <th
                                        scope="col"
                                        className="border p-2 text-left"
                                    >
                                        Data urodzenia
                                    </th>
                                    <th
                                        scope="col"
                                        className="border p-2 text-left"
                                    >
                                        Numer PKK
                                    </th>
                                    <th
                                        scope="col"
                                        className="border p-2 text-left"
                                    >
                                        Zakres szkolenia
                                    </th>
                                    <th
                                        scope="col"
                                        className="border p-2 text-left"
                                    >
                                        Rozpoczęcie
                                    </th>
                                    <th
                                        scope="col"
                                        className="border p-2 text-left"
                                    >
                                        Instruktor
                                    </th>
                                    <th
                                        scope="col"
                                        className="border p-2 text-left"
                                    >
                                        Godziny
                                    </th>
                                    <th
                                        scope="col"
                                        className="border p-2 text-left"
                                    >
                                        Zakończenie
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                {register.entries.map((entry) => (
                                    <tr key={entry.enrollmentUuid}>
                                        <td className="border p-2">
                                            {entry.ordinal}
                                        </td>
                                        <td className="border p-2">
                                            {entry.fullName}
                                        </td>
                                        <td className="border p-2">
                                            {entry.birthDate ? (
                                                <DateTime
                                                    date={entry.birthDate}
                                                    format="date"
                                                />
                                            ) : (
                                                '—'
                                            )}
                                        </td>
                                        <td className="border p-2">
                                            {entry.pkkNumber || '—'}
                                        </td>
                                        <td className="border p-2">
                                            kat. {entry.category}
                                        </td>
                                        <td className="border p-2">
                                            {entry.startedAt ? (
                                                <DateTime
                                                    date={entry.startedAt}
                                                    format="date"
                                                />
                                            ) : (
                                                '—'
                                            )}
                                        </td>
                                        <td className="border p-2">
                                            {entry.instructorName || '—'}
                                            {entry.instructorRecordNumber && (
                                                <span className="text-muted-foreground block text-xs">
                                                    nr ewid.{' '}
                                                    {
                                                        entry.instructorRecordNumber
                                                    }
                                                </span>
                                            )}
                                        </td>
                                        <td className="border p-2">
                                            teoria {entry.theoryHours ?? 0},
                                            praktyka{' '}
                                            {entry.practiceHours ?? '0'}
                                            {!entry.isClosed && (
                                                <span className="text-muted-foreground block text-xs">
                                                    stan bieżący
                                                </span>
                                            )}
                                        </td>
                                        <td className="border p-2">
                                            {entry.closedAt ? (
                                                <>
                                                    <DateTime
                                                        date={entry.closedAt}
                                                        format="date"
                                                    />
                                                    <span className="block text-xs">
                                                        {
                                                            entry.closureReasonLabel
                                                        }
                                                    </span>
                                                </>
                                            ) : (
                                                <Badge variant="secondary">
                                                    Szkolenie w toku
                                                </Badge>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}

                <p className="text-muted-foreground text-xs">
                    {register.registerVersion}
                </p>
            </article>
        </div>
    );
};

export default SchoolTrainingRegisterPage;
