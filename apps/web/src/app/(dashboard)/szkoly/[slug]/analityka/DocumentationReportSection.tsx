import { EmptyState } from '@/components/EmptyState';

import type { DocumentationReport } from './analytics-schemas';

/**
 * What paperwork is missing, and whose (AN-015).
 *
 * The lesson card is a legal record under § 18 of Dz.U. 2018 poz. 1885, so a
 * driven lesson nobody wrote down is not untidiness: it is the difference
 * between a training register that can be filed and one that cannot. The
 * missing entries lead for that reason.
 *
 * The per-instructor breakdown is shown inside the school panel and nowhere
 * else. AN-015 asks for it and forbids a public ranking in the same sentence,
 * because a documentation gap is often the office's backlog rather than the
 * instructor's carelessness.
 */
export const DocumentationReportSection = ({
    documentation,
}: {
    documentation: DocumentationReport;
}) => {
    const clean =
        documentation.lessonsWithoutEntryCount === 0 &&
        documentation.entriesWithoutSignatureCount === 0 &&
        documentation.coursesReadyForExport.length === 0;

    return (
        <section className="bg-card space-y-3 rounded-lg border p-4">
            <div className="space-y-1">
                <h2 className="font-heading text-sm font-bold">Dokumentacja</h2>
                <p className="text-muted-foreground text-xs">
                    Jazdy z ostatnich {documentation.windowDays} dni. Karta
                    jazdy jest dokumentem, więc przejechana jazda bez wpisu to
                    nie bałagan, tylko rejestr, którego nie da się złożyć.
                </p>
            </div>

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
                            <p className="text-muted-foreground text-xs">
                                Jazdy bez wpisu
                            </p>
                            <p
                                className={
                                    documentation.lessonsWithoutEntryCount > 0
                                        ? 'text-destructive font-bold tabular-nums'
                                        : 'font-bold tabular-nums'
                                }
                            >
                                {documentation.lessonsWithoutEntryCount}
                            </p>
                        </div>
                        <div className="space-y-0.5">
                            <p className="text-muted-foreground text-xs">
                                Wpisy bez podpisu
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
                            <p className="text-muted-foreground text-xs">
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
                                        <span>{row.name}</span>
                                        <span className="text-muted-foreground text-xs tabular-nums">
                                            {row.lessonsWithoutEntry} bez wpisu
                                            · {row.entriesWithoutSignature} bez
                                            podpisu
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
                    </div>
                </>
            )}
        </section>
    );
};
