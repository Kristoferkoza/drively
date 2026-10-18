import Link from 'next/link';

import { EmptyState } from '@/components/EmptyState';

import { formatPracticeHours } from '@/lib/formatters/number';
import { formatCountPl, formatDaysPl, pluralizePl } from '@/utils/pluralize-pl';

import { AnalyticsSection } from './AnalyticsSection';
import { ANALYTICS_SECTION_ID } from './analytics-answers';
import type { SchoolSla } from './analytics-schemas';

// The unrecordable wait is rendered with its reason, because a report that drops
// its unanswerable question implies it answered all of them. No median without
// the open cases beside it: the slowest case is the one that has not finished.
const formatHours = (hours: number) => {
    if (hours < 48) return formatPracticeHours(Math.round(hours));
    return formatDaysPl(Math.round(hours / 24));
};

const formatOpenCount = ({
    openCount,
    openOverdueCount,
}: Pick<SchoolSla['metrics'][number], 'openCount' | 'openOverdueCount'>) =>
    `Wciąż ${pluralizePl(openCount, { one: 'czeka', few: 'czekają', many: 'czeka' })} ${openCount}${openOverdueCount > 0 ? `, w tym ${openOverdueCount} po terminie` : ''}`;

export const ServiceSlaSection = ({
    sla,
    outstandingDocsHref,
}: {
    sla: SchoolSla;
    /** Null for a reader who may not open the list of entries to complete. */
    outstandingDocsHref: string | null;
}) => {
    return (
        <AnalyticsSection
            id={ANALYTICS_SECTION_ID.sla}
            title="Czas obsługi"
            description={
                <>
                    Sprawy z ostatnich {sla.windowDays} dni. Mediana i percentyl
                    90 liczą się po sprawach domkniętych, a obok stoi liczba
                    tych, które wciąż czekają, bo najwolniejszy przypadek to
                    zwykle ten jeszcze otwarty. Liczą się tylko sprawy, które
                    zaczęły się w tym oknie, więc „Wciąż czeka” różni się od
                    etapów w „Na czym stoją kursy”, gdzie stoi każdy otwarty
                    kurs.
                </>
            }
        >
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
                                    <span className="flex shrink-0 items-baseline gap-2 whitespace-nowrap">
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
                                                    ? 'text-danger-text text-xs'
                                                    : 'text-muted-foreground text-xs'
                                            }
                                        >
                                            {metric.metric ===
                                                'LESSON_DOCUMENTATION' &&
                                            outstandingDocsHref ? (
                                                <Link
                                                    href={outstandingDocsHref}
                                                    className="hover:text-primary underline underline-offset-4 max-sm:inline-flex max-sm:min-h-11 max-sm:items-center"
                                                >
                                                    {formatOpenCount(metric)}
                                                </Link>
                                            ) : (
                                                formatOpenCount(metric)
                                            )}
                                            .
                                        </p>
                                    )}
                                </>
                            )}
                        </li>
                    ))}
                </ul>
            )}
        </AnalyticsSection>
    );
};
