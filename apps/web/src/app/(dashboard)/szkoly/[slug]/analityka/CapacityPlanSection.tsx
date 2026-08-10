import { EmptyState } from '@/components/EmptyState';

import { formatDaysPl } from '@/utils/pluralizePl';

import type { CapacityPlan } from './analytics-schemas';

/**
 * Will the school get through its contracted hours, and when (AN-009).
 *
 * The spec asks for a first version somebody can check by hand, so the section
 * shows the two inputs next to the answer instead of only the answer. A
 * forecast nobody can argue with is a forecast nobody will trust.
 */
const hours = (value: number) => `${Math.round(value)} godz.`;

export const CapacityPlanSection = ({ plan }: { plan: CapacityPlan }) => {
    const shortfall = plan.balanceHours < 0;

    return (
        <section className="bg-card space-y-3 rounded-lg border p-4">
            <div className="space-y-1">
                <h2 className="font-heading text-sm font-bold">
                    Pojemność na najbliższe {plan.horizonWeeks} tyg.
                </h2>
                <p className="text-muted-foreground text-xs">
                    Wolne godziny instruktorów pomniejszone o historyczny udział
                    odwołań i nieobecności ({plan.cancellationRate}% z ostatnich
                    90 dni), zestawione z godzinami, które szkoła jest winna
                    obecnym kursantom.
                </p>
            </div>

            {plan.outstandingHours === 0 && plan.effectiveSupplyHours === 0 ? (
                <EmptyState
                    title="Nie ma czego planować"
                    description="Szkoła nie ma ani zaległych godzin praktyki, ani zapisanej dostępności instruktorów w tym oknie."
                    variant="inline"
                />
            ) : (
                <>
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                        <div className="space-y-0.5">
                            <p className="text-muted-foreground text-xs">
                                Realna podaż
                            </p>
                            <p className="font-bold tabular-nums">
                                {hours(plan.effectiveSupplyHours)}
                            </p>
                        </div>
                        <div className="space-y-0.5">
                            <p className="text-muted-foreground text-xs">
                                Do wyjeżdżenia
                            </p>
                            <p className="font-bold tabular-nums">
                                {hours(plan.outstandingHours)}
                            </p>
                        </div>
                        <div className="space-y-0.5">
                            <p className="text-muted-foreground text-xs">
                                {shortfall ? 'Niedobór' : 'Nadwyżka'}
                            </p>
                            <p
                                className={
                                    shortfall
                                        ? 'text-destructive font-bold tabular-nums'
                                        : 'font-bold tabular-nums'
                                }
                            >
                                {hours(Math.abs(plan.balanceHours))}
                            </p>
                        </div>
                        <div className="space-y-0.5">
                            <p className="text-muted-foreground text-xs">
                                Czas do pierwszej jazdy
                            </p>
                            <p className="font-bold tabular-nums">
                                {plan.estimatedDaysToFirstLesson === null
                                    ? 'brak wolnych godzin'
                                    : plan.estimatedDaysToFirstLesson === 0
                                      ? 'w tym tygodniu'
                                      : `ok. ${formatDaysPl(plan.estimatedDaysToFirstLesson)}`}
                            </p>
                        </div>
                    </div>

                    {plan.weeksToClearBacklog !== null && (
                        <p className="text-muted-foreground text-xs">
                            Przy obecnym tempie zaległe godziny wyjdą w około{' '}
                            {plan.weeksToClearBacklog} tyg.
                        </p>
                    )}

                    {plan.categoriesWithoutVehicle.length > 0 && (
                        <p className="text-destructive text-xs">
                            Kategorie bez czynnego pojazdu:{' '}
                            {plan.categoriesWithoutVehicle.join(', ')}. Godziny
                            instruktorów są, ale nie ma czym jeździć.
                        </p>
                    )}

                    {plan.categoryQueues.length > 0 && (
                        <div className="space-y-1 border-t pt-3">
                            <p className="text-sm font-bold">
                                Kolejka według kategorii
                            </p>
                            <ul className="space-y-1">
                                {plan.categoryQueues.map((queue) => (
                                    <li
                                        key={queue.category}
                                        className="flex items-baseline justify-between gap-3 text-sm"
                                    >
                                        <span>{queue.category}</span>
                                        <span className="flex items-baseline gap-2">
                                            <span className="font-bold tabular-nums">
                                                {hours(queue.outstandingHours)}
                                            </span>
                                            <span className="text-muted-foreground text-xs tabular-nums">
                                                {queue.studentCount} kurs.
                                            </span>
                                        </span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}

                    {plan.instructorsNeedingRelief.length > 0 && (
                        <div className="space-y-1 border-t pt-3">
                            <p className="text-sm font-bold">
                                Instruktorzy do odciążenia
                            </p>
                            <p className="text-muted-foreground text-xs">
                                Kolejka co najmniej półtora raza większa niż
                                mediana zespołu.
                            </p>
                            <ul className="space-y-1">
                                {plan.instructorsNeedingRelief.map(
                                    (instructor) => (
                                        <li
                                            key={instructor.membershipUuid}
                                            className="flex items-baseline justify-between gap-3 text-sm"
                                        >
                                            <span>{instructor.name}</span>
                                            <span className="text-muted-foreground text-xs tabular-nums">
                                                {instructor.queueCount}{' '}
                                                kursantów ·{' '}
                                                {hours(instructor.freeHours)}{' '}
                                                wolne
                                            </span>
                                        </li>
                                    ),
                                )}
                            </ul>
                        </div>
                    )}
                </>
            )}
        </section>
    );
};
