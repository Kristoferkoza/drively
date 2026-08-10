import { EmptyState } from '@/components/EmptyState';

import { formatCountPl, formatDaysPl, pluralizePl } from '@/utils/pluralizePl';

import type { SchoolSla } from './analytics-schemas';

/**
 * How long the school makes people wait, and how often it is too long (AN-006).
 *
 * Two things this section refuses to do. It does not hide the wait the product
 * cannot record: that metric is rendered with its reason, because a report that
 * drops its unanswerable question implies it answered all of them. And it does
 * not show a median without the open cases next to it, since the slowest case
 * is always the one that has not finished yet.
 */
const formatHours = (hours: number) => {
    if (hours < 48) return `${Math.round(hours)} h`;
    return formatDaysPl(Math.round(hours / 24));
};

export const ServiceSlaSection = ({ sla }: { sla: SchoolSla }) => {
    return (
        <section className="bg-card space-y-3 rounded-lg border p-4">
            <div className="space-y-1">
                <h2 className="font-heading text-sm font-bold">Czas obsługi</h2>
                <p className="text-muted-foreground text-xs">
                    Sprawy z ostatnich {sla.windowDays} dni. Mediana i percentyl
                    90 liczą się po sprawach domkniętych, a obok stoi liczba
                    tych, które wciąż czekają, bo najwolniejszy przypadek to
                    zwykle ten jeszcze otwarty.
                </p>
            </div>

            {!sla.isMeasured ? (
                <EmptyState
                    title="Brak spraw w tym okresie"
                    description="W wybranym oknie nie zaczęła się żadna sprawa, którą ten raport mierzy."
                    variant="inline"
                />
            ) : (
                <ul className="space-y-3">
                    {sla.metrics.map((metric) => (
                        <li
                            key={metric.metric}
                            className="space-y-1 border-b pb-3 last:border-b-0 last:pb-0"
                        >
                            <div className="flex items-baseline justify-between gap-3 text-sm">
                                <span>{metric.label}</span>
                                {metric.medianHours !== null && (
                                    <span className="flex items-baseline gap-2">
                                        <span className="font-bold tabular-nums">
                                            {formatHours(metric.medianHours)}
                                        </span>
                                        {metric.p90Hours !== null && (
                                            <span className="text-muted-foreground text-xs tabular-nums">
                                                p90{' '}
                                                {formatHours(metric.p90Hours)}
                                            </span>
                                        )}
                                    </span>
                                )}
                            </div>

                            {!metric.isMeasurable ? (
                                <p className="text-muted-foreground text-xs">
                                    Produkt nie zapisuje reakcji na opinię, więc
                                    tego czasu nie da się jeszcze zmierzyć.
                                    Zmierzenie go wymaga najpierw zapisywania
                                    reakcji, a to zmiana produktowa, nie
                                    analityczna.
                                </p>
                            ) : (
                                <>
                                    {metric.closedCount === 0 ? (
                                        <p className="text-muted-foreground text-xs">
                                            Żadna sprawa tego typu nie domknęła
                                            się w tym okresie.
                                        </p>
                                    ) : (
                                        <p className="text-muted-foreground text-xs">
                                            {formatCountPl(metric.closedCount, {
                                                one: 'domknięta',
                                                few: 'domknięte',
                                                many: 'domkniętych',
                                            })}
                                            , cel{' '}
                                            {formatHours(
                                                metric.targetHours ?? 0,
                                            )}
                                            {metric.overTargetCount > 0 &&
                                                `, poza celem ${metric.overTargetCount}`}
                                            .
                                        </p>
                                    )}

                                    {metric.openCount > 0 && (
                                        <p
                                            className={
                                                metric.openOverdueCount > 0
                                                    ? 'text-destructive text-xs'
                                                    : 'text-muted-foreground text-xs'
                                            }
                                        >
                                            Wciąż{' '}
                                            {pluralizePl(metric.openCount, {
                                                one: 'czeka',
                                                few: 'czekają',
                                                many: 'czeka',
                                            })}{' '}
                                            {metric.openCount}
                                            {metric.openOverdueCount > 0 &&
                                                `, w tym ${metric.openOverdueCount} po terminie`}
                                            .
                                        </p>
                                    )}
                                </>
                            )}
                        </li>
                    ))}
                </ul>
            )}
        </section>
    );
};
