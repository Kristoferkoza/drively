import Link from 'next/link';

import { EmptyState } from '@/components/EmptyState';

import { AnalyticsSection } from './AnalyticsSection';
import type { DocumentationReport } from './analytics-schemas';

const LIST_LINK_CLASS =
    'hover:text-primary underline underline-offset-4 max-sm:inline-flex max-sm:min-h-11 max-sm:items-center';
// Every tile label is as tall as the linked one below `sm`, so the counts stay level.
const TILE_LABEL_CLASS =
    'text-muted-foreground text-xs max-sm:flex max-sm:min-h-11 max-sm:items-center';

// A driven lesson nobody wrote down is the difference between a filable training
// register and one that is not, so missing entries lead. The per-instructor
// breakdown never becomes a public ranking: a gap is often the office's backlog.
export const DocumentationReportSection = ({
    documentation,
    outstandingDocsHref,
}: {
    documentation: DocumentationReport;
    /** Null for a reader who may not open the list of entries to complete. */
    outstandingDocsHref: string | null;
}) => {
    const clean =
        documentation.lessonsWithoutEntryCount === 0 &&
        documentation.entriesWithoutSignatureCount === 0 &&
        documentation.coursesReadyForExport.length === 0;

    return (
        <AnalyticsSection
            title="Dokumentacja"
            description={
                <>
                    Jazdy z ostatnich {documentation.windowDays} dni. Karta
                    jazdy jest dokumentem, więc przejechana jazda bez wpisu to
                    nie bałagan, tylko rejestr, którego nie da się złożyć.
                </>
            }
        >
            {clean ? (
                <EmptyState
                    title="Dokumentacja bez zaległości"
                    description="Każda zakończona jazda w tym oknie ma wpis, a każdy wpis ma komplet podpisów."
                    variant="inline"
                />
            ) : (
                <>
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                        <div className="space-y-0.5">
                            <p className={TILE_LABEL_CLASS}>Jazdy bez wpisu</p>
                            <p
                                className={
                                    documentation.lessonsWithoutEntryCount > 0
                                        ? 'text-danger-text font-bold tabular-nums'
                                        : 'font-bold tabular-nums'
                                }
                            >
                                {documentation.lessonsWithoutEntryCount}
                            </p>
                        </div>
                        <div className="space-y-0.5">
                            <p className={TILE_LABEL_CLASS}>
                                {outstandingDocsHref ? (
                                    <Link
                                        href={outstandingDocsHref}
                                        className={LIST_LINK_CLASS}
                                    >
                                        Wpisy bez podpisu
                                    </Link>
                                ) : (
                                    'Wpisy bez podpisu'
                                )}
                            </p>
                            <p className="font-bold tabular-nums">
                                {documentation.entriesWithoutSignatureCount}
                            </p>
                            <p className="text-muted-foreground text-xs">
                                instruktor{' '}
                                {
                                    documentation.entriesWithoutInstructorSignature
                                }
                                , kursant{' '}
                                {documentation.entriesWithoutStudentSignature}
                            </p>
                        </div>
                        <div className="space-y-0.5">
                            <p className={TILE_LABEL_CLASS}>
                                Gotowe do eksportu
                            </p>
                            <p className="font-bold tabular-nums">
                                {documentation.coursesReadyForExport.length}
                            </p>
                        </div>
                    </div>

                    <div className="flex flex-wrap gap-x-4 gap-y-1 border-t pt-3 text-xs">
                        <span className="text-muted-foreground">
                            Poprawki: {documentation.amendments.total} (
                            {documentation.amendments.pending} oczekuje,{' '}
                            {documentation.amendments.approved} zatwierdzonych,{' '}
                            {documentation.amendments.rejected} odrzuconych)
                        </span>
                        <span className="text-muted-foreground">
                            Zaświadczenia: {documentation.certificatesIssued}{' '}
                            wydanych, {documentation.certificatesRefused} odmów
                        </span>
                    </div>

                    {documentation.instructorGaps.length > 0 && (
                        <div className="space-y-1 border-t pt-3">
                            <p className="text-sm font-bold">
                                Braki według instruktora
                            </p>
                            <p className="text-muted-foreground text-xs">
                                Widok wewnętrzny szkoły. Brak w dokumentacji
                                bywa zaległością biura, nie niedbałością
                                instruktora, więc to nie jest ranking i nie
                                wychodzi poza panel.
                            </p>
                            <ul className="space-y-1">
                                {documentation.instructorGaps.map((row) => (
                                    <li
                                        key={row.membershipUuid || row.name}
                                        className="flex items-baseline justify-between gap-3 text-sm"
                                    >
                                        {/* An empty uuid groups lessons with no instructor, which no list filter selects. */}
                                        {outstandingDocsHref &&
                                        row.membershipUuid ? (
                                            <Link
                                                href={`${outstandingDocsHref}?instruktor=${row.membershipUuid}`}
                                                className={LIST_LINK_CLASS}
                                            >
                                                {row.name}
                                            </Link>
                                        ) : (
                                            <span>{row.name}</span>
                                        )}
                                        <span className="text-muted-foreground text-xs tabular-nums">
                                            {row.lessonsWithoutEntry} bez wpisu
                                            · {row.entriesWithoutSignature} bez
                                            podpisu instruktora
                                        </span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}

                    <div className="border-t pt-3">
                        <p className="text-muted-foreground text-xs">
                            Średni czas uzupełnienia dokumentacji stoi w sekcji
                            „Czas obsługi" powyżej, razem z medianą i
                            percentylem 90. Unieważnionych eksportów nie da się
                            policzyć: produkt zapisuje wydanie zaświadczenia i
                            odmowę, ale nie wycofanie po wydaniu.
                        </p>
                        <p className="text-muted-foreground mt-1 text-xs">
                            „Wpisy bez podpisu” liczą wpisy, którym brakuje choć
                            jednego podpisu, a „Wciąż czeka” w „Czasie obsługi”
                            wpisy jeszcze niezamknięte, także te z kompletem
                            podpisów, więc te liczby się różnią. Lista „Do
                            uzupełnienia” pokazuje wpisy czekające na
                            uzupełnienie albo podpis z każdej daty, nie tylko z
                            ostatnich {documentation.windowDays} dni.
                        </p>
                    </div>
                </>
            )}
        </AnalyticsSection>
    );
};
