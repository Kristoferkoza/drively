import { EmptyState } from '@/components/EmptyState';

import type { TrainingFunnel } from './analytics-schemas';

/**
 * From an inquiry to the state exam, and who stopped on the way (L26-AN-07).
 *
 * The steps below the enrolment follow the same people; the inquiry above it
 * does not, because a lead has no account. That break is drawn rather than
 * hidden - a single unbroken funnel would claim a conversion nobody measured.
 */
export const TrainingFunnelSection = ({
    funnel,
}: {
    funnel: TrainingFunnel;
}) => {
    const widest = Math.max(...funnel.steps.map((step) => step.people), 1);

    return (
        <section className="bg-card space-y-3 rounded-lg border p-4">
            <div className="space-y-1">
                <h2 className="font-heading text-sm font-bold">
                    Od zapytania do egzaminu
                </h2>
                <p className="text-muted-foreground text-xs">
                    Kursanci zapisani w ostatnich {funnel.windowDays} dniach i
                    to, jak daleko doszli. Świeży zapis nie zdążył jeszcze
                    dojechać do egzaminu — dolne kroki dotyczą tych, którzy
                    mieli na to czas.
                </p>
            </div>

            {!funnel.isMeasured ? (
                <EmptyState
                    title="Brak kursantów w tym okresie"
                    description="W wybranym oknie nikt się nie zapisał ani nie wysłał zapytania, więc nie ma czego liczyć."
                    variant="inline"
                />
            ) : (
                <>
                    <ol className="space-y-2">
                        {funnel.steps.map((step) => (
                            <li key={step.step} className="space-y-1">
                                <div className="flex items-baseline justify-between gap-3 text-sm">
                                    <span>
                                        {step.label}
                                        {!step.isCohort && (
                                            <span className="text-muted-foreground text-xs">
                                                {' '}
                                                · osobny licznik
                                            </span>
                                        )}
                                    </span>
                                    <span className="flex items-baseline gap-2">
                                        <span className="font-bold tabular-nums">
                                            {step.people}
                                        </span>
                                        {step.conversionFromPrevious !==
                                            null && (
                                            <span className="text-muted-foreground text-xs tabular-nums">
                                                {step.conversionFromPrevious}% z
                                                poprzedniego kroku
                                            </span>
                                        )}
                                    </span>
                                </div>
                                <div
                                    className="bg-muted h-2 rounded-full"
                                    aria-hidden="true"
                                >
                                    <div
                                        className="bg-primary h-2 rounded-full"
                                        style={{
                                            width: `${Math.round((step.people / widest) * 100)}%`,
                                        }}
                                    />
                                </div>
                            </li>
                        ))}
                    </ol>

                    <div className="border-t pt-3 text-sm">
                        <p className="font-bold">Przerwane kursy</p>
                        {funnel.churn.rate === null ? (
                            <p className="text-muted-foreground text-xs">
                                Nikt się nie zapisał w tym okresie, więc nie ma
                                od czego liczyć odsetka.
                            </p>
                        ) : (
                            <p className="text-muted-foreground text-xs">
                                {funnel.churn.interrupted} z zapisanych, czyli{' '}
                                {funnel.churn.rate}%. Z tego{' '}
                                {funnel.churn.interruptedBeforeFirstLesson}{' '}
                                przed pierwszą jazdą — to inny problem niż
                                rezygnacja w połowie kursu.
                            </p>
                        )}
                    </div>
                </>
            )}
        </section>
    );
};
