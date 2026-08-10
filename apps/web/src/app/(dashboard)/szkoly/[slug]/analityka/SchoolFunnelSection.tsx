import { EmptyState } from '@/components/EmptyState';

import { formatDaysPl, pluralizePl } from '@/utils/pluralizePl';

import type { SchoolFunnel } from './analytics-schemas';

/**
 * The school's own discovery funnel (L26-AN-04).
 *
 * Four steps, no market comparison. The owner's ruling of 2026-07-31: with a
 * dozen schools in a city an average is reversible to a single competitor, so
 * there is nothing here about anybody else.
 *
 * A bar chart was the obvious choice and the wrong one: four numbers of wildly
 * different magnitude make the bottom step invisible, and the thing the reader
 * needs is the share between neighbouring rows, which a table states outright.
 */
export const SchoolFunnelSection = ({ funnel }: { funnel: SchoolFunnel }) => {
    const widest = Math.max(...funnel.steps.map((step) => step.people), 1);

    return (
        <section className="bg-card space-y-3 rounded-lg border p-4">
            <div className="space-y-1">
                <h2 className="font-heading text-sm font-bold">
                    Skąd biorą się kursanci
                </h2>
                <p className="text-muted-foreground text-xs">
                    {pluralizePl(funnel.windowDays, {
                        one: 'Ostatni',
                        few: 'Ostatnie',
                        many: 'Ostatnie',
                    })}{' '}
                    {formatDaysPl(funnel.windowDays)}. Liczymy osoby, nie
                    odsłony. Ostatni krok pochodzi z opłaconych zapisów, nie z
                    pomiaru w przeglądarce.
                </p>
            </div>

            {!funnel.isMeasured ? (
                // Four zeros would read as "nikt nie przyszedł". This says what
                // is actually true: nothing was recorded in this window yet.
                <EmptyState
                    title="Nie mamy jeszcze pomiaru"
                    description="W tym okresie nie zapisaliśmy żadnego kroku. Liczby pojawią się, gdy ktoś zobaczy szkołę w wyszukiwarce."
                    variant="inline"
                />
            ) : (
                <ol className="space-y-2">
                    {funnel.steps.map((step) => (
                        <li key={step.step} className="space-y-1">
                            <div className="flex items-baseline justify-between gap-3 text-sm">
                                <span>{step.label}</span>
                                <span className="flex items-baseline gap-2">
                                    <span className="font-bold tabular-nums">
                                        {step.people}
                                    </span>
                                    {step.conversionFromPrevious !== null && (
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
            )}
        </section>
    );
};
