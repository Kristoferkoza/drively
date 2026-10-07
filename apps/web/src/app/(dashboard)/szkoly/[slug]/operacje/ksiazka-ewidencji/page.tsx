import Link from 'next/link';
import { notFound } from 'next/navigation';

import { BookOpen } from 'lucide-react';

import { EmptyState } from '@/components/EmptyState';
import { Heading } from '@/components/Heading';
import { StaticTable, createColumn } from '@/components/static-table';
import { DateTime } from '@/components/time/DateTime';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';

import { formatPracticeHours } from '@/lib/formatters/number';
import { formatPkkNumber } from '@/lib/pkk';
import { schoolRoutes } from '@/lib/routes';
import { privatePageMetadata } from '@/lib/seo/metadata';
import { isForbidden, queryOrForbidden } from '@/server';
import { schoolsApiPaths } from '@/server/api-paths/schools';

import { getStudentOperationsAccess } from '../../lib/student-operations-access';
import { SchoolAreaForbidden } from '../../shared/components/SchoolAreaForbidden';
import { AuthorityReportPrintButton } from '../zgloszenia/AuthorityReportPrintButton';
import { AUTHORITY_REPORT_PRINT_STYLES } from '../zgloszenia/authority-report-print-styles';
import { TrainingRegisterSearch } from './TrainingRegisterSearch';
import type { TrainingRegister } from './training-register-schemas';
import { rawTrainingRegisterSchema } from './training-register-schemas';
import { filterRegisterEntriesByName } from './training-register-search';
import {
    formatRegisterYearHeading,
    groupEntriesByRegisterYear,
} from './training-register-years';

export const metadata = privatePageMetadata(
    'Książka ewidencji osób szkolonych',
    'Rejestr osób szkolonych wymagany § 6 rozporządzenia, uzupełniany o godziny i datę po zakończeniu lub przerwaniu szkolenia.',
);

type RegisterEntry = TrainingRegister['entries'][number];

// The columns follow section 6 of the regulation, in its order. Below `md` the
// shared table falls back to one card per person, which the hand-rolled grid
// this replaced could not do: on a phone it was a nine-column spreadsheet.
const registerColumns = [
    createColumn<RegisterEntry>({
        header: 'Lp.',
        cell: (entry) => entry.ordinal,
        width: 'fit',
        role: 'meta',
    }),
    createColumn<RegisterEntry>({
        header: 'Osoba szkolona',
        cell: (entry) => entry.fullName,
        cellClassName: 'font-bold',
        role: 'title',
    }),
    createColumn<RegisterEntry>({
        header: 'Data urodzenia',
        cell: (entry) =>
            entry.birthDate ? (
                <DateTime date={entry.birthDate} format="date" />
            ) : (
                '—'
            ),
    }),
    createColumn<RegisterEntry>({
        header: 'Numer PKK',
        // Stored as bare digits; grouped here for the same reason the form
        // groups them, so a register entry can be compared against a printout
        // block by block.
        cell: (entry) => (
            <span className="whitespace-nowrap tabular-nums">
                {formatPkkNumber(entry.pkkNumber) || '—'}
            </span>
        ),
    }),
    createColumn<RegisterEntry>({
        header: 'Zakres szkolenia',
        cell: (entry) => `kat. ${entry.category}`,
    }),
    createColumn<RegisterEntry>({
        header: 'Rozpoczęcie',
        cell: (entry) =>
            entry.startedAt ? (
                <DateTime date={entry.startedAt} format="date" />
            ) : (
                '—'
            ),
    }),
    createColumn<RegisterEntry>({
        header: 'Instruktor',
        cell: (entry) => (
            <>
                {entry.instructorName || '—'}
                {entry.instructorRecordNumber && (
                    <span className="text-muted-foreground block text-xs">
                        nr ewid. {entry.instructorRecordNumber}
                    </span>
                )}
            </>
        ),
    }),
    createColumn<RegisterEntry>({
        header: 'Godziny',
        cell: (entry) => (
            <>
                teoria {formatPracticeHours(entry.theoryHours ?? 0)}, praktyka{' '}
                {formatPracticeHours(entry.practiceHours ?? 0)}
                {!entry.isClosed && (
                    <span className="text-muted-foreground block text-xs">
                        stan bieżący
                    </span>
                )}
            </>
        ),
    }),
    createColumn<RegisterEntry>({
        header: 'Zakończenie',
        cell: (entry) =>
            entry.closedAt ? (
                <>
                    <DateTime date={entry.closedAt} format="date" />
                    <span className="block text-xs">
                        {entry.closureReasonLabel}
                    </span>
                </>
            ) : (
                <Badge variant="secondary">Szkolenie w toku</Badge>
            ),
    }),
];

const SchoolTrainingRegisterPage = async ({
    params,
    searchParams,
}: {
    params: Promise<{ slug: string }>;
    searchParams: Promise<{ rok?: string; szukaj?: string }>;
}) => {
    const { slug } = await params;
    const { rok, szukaj = '' } = await searchParams;
    const { access, denial } = await getStudentOperationsAccess(
        slug,
        'tab:operations:register',
        { schoolWide: true },
    );
    if (!access) return denial;

    const register = await queryOrForbidden(
        schoolsApiPaths.membershipTrainingRegister.format({ schoolSlug: slug }),
        rawTrainingRegisterSchema,
        {
            nullableStatuses: [404],
            params: rok ? { year: rok } : undefined,
        },
    );
    if (isForbidden(register)) {
        return (
            <SchoolAreaForbidden
                titleAs="h2"
                schoolSlug={slug}
                denied="tab:operations:school-wide"
            />
        );
    }
    if (!register) notFound();

    const basePath = schoolRoutes.operationsTab.format({
        schoolSlug: slug,
        tab: 'ksiazka-ewidencji',
    });
    const entries = filterRegisterEntriesByName(register.entries, szukaj);
    const yearGroups = groupEntriesByRegisterYear(entries);

    return (
        <div className="space-y-6" data-authority-report-document>
            <style>{AUTHORITY_REPORT_PRINT_STYLES}</style>

            <div
                data-authority-report-chrome
                className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between"
            >
                <div className="space-y-1">
                    <Heading level={2}>
                        Książka ewidencji osób szkolonych
                    </Heading>
                    <p className="text-muted-foreground text-sm">
                        Rejestr prowadzony przez szkołę. Wpis powstaje, gdy
                        zapisujesz kursanta na kurs, a przy zamknięciu kursu
                        uzupełnia się o godziny, datę i powód zakończenia z tej
                        chwili.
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

            {register.entries.length > 0 && (
                <div data-authority-report-chrome>
                    <TrainingRegisterSearch />
                </div>
            )}

            <Card data-authority-report-root>
                <CardHeader>
                    <CardTitle as="h3">
                        {register.schoolName}
                        {register.year ? ` · rocznik ${register.year}` : ''}
                    </CardTitle>
                    <CardDescription className="space-y-1 text-xs">
                        <span className="block">{register.legalBasis}</span>
                        <span className="block">
                            Wpisów: {register.summary.totalCount} · zamkniętych:{' '}
                            {register.summary.closedCount} · w trakcie:{' '}
                            {register.summary.openCount}
                        </span>
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    {register.entries.length === 0 ? (
                        <EmptyState
                            icon={BookOpen}
                            title="Brak wpisów w książce ewidencji"
                            description="Wpis powstaje z chwilą zapisania kursanta na kurs."
                            variant="inline"
                            titleAs="p"
                        />
                    ) : entries.length === 0 ? (
                        <EmptyState
                            icon={BookOpen}
                            title="Nie ma takiej osoby w książce"
                            description={`Żaden wpis nie pasuje do „${szukaj.trim()}”. Sprawdź pisownię albo wybierz inny rocznik.`}
                            variant="inline"
                            titleAs="p"
                        />
                    ) : (
                        yearGroups.map((group) => (
                            <section
                                key={group.year ?? 'bez-daty'}
                                className="space-y-2"
                            >
                                {yearGroups.length > 1 && (
                                    <h4 className="font-heading text-sm font-bold">
                                        {formatRegisterYearHeading(group.year)}
                                    </h4>
                                )}
                                <StaticTable
                                    data={group.entries}
                                    columns={registerColumns}
                                    caption={`Osoby szkolone w szkole ${register.schoolName}${
                                        group.year
                                            ? `, rocznik ${group.year}`
                                            : ''
                                    }`}
                                    getRowKey={(entry) => entry.enrollmentUuid}
                                    emptyMessage="Brak wpisów w wybranym roczniku."
                                    classNames={{ table: 'tabular-nums' }}
                                />
                            </section>
                        ))
                    )}

                    {/* Printed only: the template line belongs to the paper, on screen it read as an internal note. */}
                    <p className="text-muted-foreground hidden text-xs print:block">
                        {register.registerVersion}
                    </p>
                </CardContent>
            </Card>
        </div>
    );
};

export default SchoolTrainingRegisterPage;
