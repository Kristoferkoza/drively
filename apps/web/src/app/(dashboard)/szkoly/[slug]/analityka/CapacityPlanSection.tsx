import { EmptyState } from '@/components/EmptyState';

import {
    formatNumber,
    formatPercent,
    formatPracticeHours,
} from '@/lib/formatters/number';
import { formatDaysPl } from '@/utils/pluralize-pl';

import { AnalyticsSection } from './AnalyticsSection';
import { ANALYTICS_SECTION_ID } from './analytics-answers';
import type { CapacityPlan } from './analytics-schemas';

/** Shows the two inputs next to the answer: a forecast nobody can argue with is one nobody trusts. */
const hours = (value: number) => formatPracticeHours(Math.round(value));

export const CapacityPlanSection = ({ plan }: { plan: CapacityPlan }) => {
    const shortfall = plan.balanceHours < 0;

    return (
        <AnalyticsSection
            id={ANALYTICS_SECTION_ID.capacity}
            title={<>Pojemność na najbliższe {plan.horizonWeeks} tyg.</>}
            description={
                <>
                    Wolne godziny instruktorów pomniejszone o historyczny udział
                    odwołań i nieobecności (
                    {formatPercent(plan.cancellationRate)} z ostatnich 90 dni),
                    zestawione z godzinami, które szkoła jest winna obecnym
                    kursantom.
                </>
            }
        >
            {plan.outstandingHours === 0 && plan.effectiveSupplyHours === 0 ? (
                <EmptyState
                    title="Brak danych do planu"
                    description="Plan pojawi się, gdy instruktorzy zapiszą dostępność albo kursanci będą mieli godziny praktyki do przejechania."
                    variant="inline"
                />
            ) : (
                <>
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                        <div className="space-y-0.5">
                            <p className="text-muted-foreground text-xs">
                                Dostępne godziny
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
                                        ? 'text-danger-text font-bold tabular-nums'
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
                            Przy obecnym tempie zaległe godziny zostaną
                            przejechane w ciągu około{' '}
                            {formatNumber(plan.weeksToClearBacklog)} tyg.
                        </p>
                    )}

                    {plan.categoriesWithoutVehicle.length > 0 && (
                        <p className="text-danger-text text-xs">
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
        </AnalyticsSection>
    );
};
