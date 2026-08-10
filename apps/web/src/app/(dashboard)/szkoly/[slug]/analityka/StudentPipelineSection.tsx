import Link from 'next/link';

import { EmptyState } from '@/components/EmptyState';

import { schoolRoutes } from '@/lib/routes';
import { formatDaysPl } from '@/utils/pluralizePl';

import type { StudentPipeline } from './analytics-schemas';

/**
 * Where every open course is standing right now (L26-AN-10).
 *
 * The training funnel above follows a cohort forward. This is the Monday
 * morning question instead: of the courses running today, where is each one
 * stuck and which have been stuck too long.
 *
 * Every row links to the student list filtered by the same stage, and the
 * backend filters it with the very expression it counted with - so a stage
 * reading 7 opens a list of 7.
 */
const dayLabel = (days: number) => formatDaysPl(days);

export const StudentPipelineSection = ({
    pipeline,
    schoolSlug,
}: {
    pipeline: StudentPipeline;
    schoolSlug: string;
}) => {
    const widest = Math.max(...pipeline.stages.map((stage) => stage.count), 1);

    return (
        <section className="bg-card space-y-3 rounded-lg border p-4">
            <div className="space-y-1">
                <h2 className="font-heading text-sm font-bold">
                    Na czym stoją kursy
                </h2>
                <p className="text-muted-foreground text-xs">
                    Wszystkie otwarte kursy, niezależnie od tego, jak dawno się
                    zaczęły, oraz zamknięte z ostatnich 12 miesięcy. Mediana
                    liczy czas od wejścia na etap. Kliknij etap, żeby zobaczyć
                    tych kursantów na liście.
                </p>
            </div>

            {pipeline.totalCount === 0 ? (
                <EmptyState
                    title="Brak kursów do pokazania"
                    description="Szkoła nie ma otwartych kursów ani zamkniętych w ostatnim roku, więc nie ma czego rozstawić na etapy."
                    variant="inline"
                />
            ) : (
                <ol className="space-y-2">
                    {pipeline.stages.map((stage) => (
                        <li key={stage.stage} className="space-y-1">
                            <div className="flex items-baseline justify-between gap-3 text-sm">
                                {stage.count > 0 ? (
                                    <Link
                                        href={`${schoolRoutes.students.format({ schoolSlug })}?etap=${stage.stage}`}
                                        className="hover:text-primary underline-offset-4 hover:underline"
                                    >
                                        {stage.label}
                                    </Link>
                                ) : (
                                    <span className="text-muted-foreground">
                                        {stage.label}
                                    </span>
                                )}
                                <span className="flex items-baseline gap-2">
                                    <span className="font-bold tabular-nums">
                                        {stage.count}
                                    </span>
                                    {stage.medianDaysInStage !== null && (
                                        <span className="text-muted-foreground text-xs tabular-nums">
                                            mediana{' '}
                                            {dayLabel(stage.medianDaysInStage)}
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
                                        width: `${Math.round((stage.count / widest) * 100)}%`,
                                    }}
                                />
                            </div>

                            {stage.overdueCount > 0 &&
                                stage.overdueDays !== null && (
                                    <p className="text-destructive text-xs">
                                        {stage.overdueCount} ponad{' '}
                                        {dayLabel(stage.overdueDays)} na tym
                                        etapie
                                    </p>
                                )}

                            {/* A median over half a stage is a different claim
                                than a median over all of it, and the panel says
                                which one it is showing. */}
                            {stage.count > 0 &&
                                stage.measuredCount < stage.count && (
                                    <p className="text-muted-foreground text-xs">
                                        Czas policzony dla {stage.measuredCount}{' '}
                                        z {stage.count}. Reszta nie ma zapisanej
                                        daty wejścia na etap.
                                    </p>
                                )}
                        </li>
                    ))}
                </ol>
            )}
        </section>
    );
};
