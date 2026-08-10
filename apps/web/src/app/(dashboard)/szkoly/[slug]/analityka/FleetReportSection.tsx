import { EmptyState } from '@/components/EmptyState';

import { formatCountPl, formatDaysPl } from '@/utils/pluralizePl';

import type { FleetReport } from './analytics-schemas';

/**
 * What the cars did, and which papers are about to expire (AN-014).
 *
 * The expiring-documents list leads on purpose: a lapsed inspection stops a car
 * today, while utilisation is something to think about this month. Anything
 * already expired sits at the top with a negative day count rather than
 * dropping off a forward-looking list exactly when it starts to matter.
 */
export const FleetReportSection = ({ fleet }: { fleet: FleetReport }) => {
    const busiest = Math.max(...fleet.vehicles.map((row) => row.hours), 1);

    return (
        <section className="bg-card space-y-3 rounded-lg border p-4">
            <div className="space-y-1">
                <h2 className="font-heading text-sm font-bold">Flota</h2>
                <p className="text-muted-foreground text-xs">
                    Godziny liczone z zakończonych jazdek z ostatnich{' '}
                    {fleet.windowDays} dni. Jazda zaplanowana to zamiar, a
                    odwołana to godzina, której auto nie przepracowało, więc
                    żadna z nich tu nie wchodzi.
                </p>
            </div>

            {fleet.vehicleCount === 0 ? (
                <EmptyState
                    title="Brak pojazdów"
                    description="Szkoła nie ma zapisanego żadnego pojazdu poza wycofanymi."
                    variant="inline"
                />
            ) : (
                <>
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                        <div className="space-y-0.5">
                            <p className="text-muted-foreground text-xs">
                                Pojazdy
                            </p>
                            <p className="font-bold tabular-nums">
                                {fleet.vehicleCount}
                            </p>
                        </div>
                        <div className="space-y-0.5">
                            <p className="text-muted-foreground text-xs">
                                W serwisie
                            </p>
                            <p
                                className={
                                    fleet.inServiceCount > 0
                                        ? 'text-destructive font-bold tabular-nums'
                                        : 'font-bold tabular-nums'
                                }
                            >
                                {fleet.inServiceCount}
                            </p>
                        </div>
                        <div className="space-y-0.5">
                            <p className="text-muted-foreground text-xs">
                                Godziny
                            </p>
                            <p className="font-bold tabular-nums">
                                {fleet.totalHours}
                            </p>
                        </div>
                        <div className="space-y-0.5">
                            <p className="text-muted-foreground text-xs">
                                Jazdy
                            </p>
                            <p className="font-bold tabular-nums">
                                {fleet.totalLessonCount}
                            </p>
                        </div>
                    </div>

                    {fleet.expiringDocuments.length > 0 && (
                        <div className="space-y-1 border-t pt-3">
                            <p className="text-sm font-bold">
                                Dokumenty do odnowienia
                            </p>
                            <ul className="space-y-1">
                                {fleet.expiringDocuments.map((doc) => (
                                    <li
                                        key={`${doc.vehicleUuid}-${doc.document}`}
                                        className="flex items-baseline justify-between gap-3 text-sm"
                                    >
                                        <span>
                                            {doc.registrationNumber ||
                                                doc.vehicle}{' '}
                                            <span className="text-muted-foreground text-xs">
                                                {doc.documentLabel}
                                            </span>
                                        </span>
                                        <span
                                            className={
                                                doc.daysLeft < 0
                                                    ? 'text-destructive text-xs tabular-nums'
                                                    : 'text-muted-foreground text-xs tabular-nums'
                                            }
                                        >
                                            {doc.daysLeft < 0
                                                ? `${formatDaysPl(-doc.daysLeft)} po terminie`
                                                : `zostało ${formatDaysPl(doc.daysLeft)}`}
                                        </span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}

                    {fleet.vehicles.length > 0 && (
                        <div className="space-y-1 border-t pt-3">
                            <p className="text-sm font-bold">
                                Wykorzystanie pojazdów
                            </p>
                            <ol className="space-y-2">
                                {fleet.vehicles.map((row) => (
                                    <li
                                        key={row.vehicleUuid}
                                        className="space-y-1"
                                    >
                                        <div className="flex items-baseline justify-between gap-3 text-sm">
                                            <span>
                                                {row.registrationNumber ||
                                                    row.vehicle}
                                            </span>
                                            <span className="flex items-baseline gap-2">
                                                <span className="font-bold tabular-nums">
                                                    {row.hours} godz.
                                                </span>
                                                <span className="text-muted-foreground text-xs tabular-nums">
                                                    {formatCountPl(
                                                        row.lessonCount,
                                                        {
                                                            one: 'jazda',
                                                            few: 'jazdy',
                                                            many: 'jazd',
                                                        },
                                                    )}
                                                </span>
                                            </span>
                                        </div>
                                        <div
                                            className="bg-muted h-1.5 rounded-full"
                                            aria-hidden="true"
                                        >
                                            <div
                                                className="bg-primary h-1.5 rounded-full"
                                                style={{
                                                    width: `${Math.round((row.hours / busiest) * 100)}%`,
                                                }}
                                            />
                                        </div>
                                    </li>
                                ))}
                            </ol>
                        </div>
                    )}

                    {fleet.idleVehicles.length > 0 && (
                        <div className="space-y-1 border-t pt-3">
                            <p className="text-sm font-bold">
                                Pojazdy bez ani jednej jazdy
                            </p>
                            <p className="text-muted-foreground text-xs">
                                {fleet.idleVehicles
                                    .map(
                                        (row) =>
                                            row.registrationNumber ||
                                            row.vehicle,
                                    )
                                    .join(', ')}
                            </p>
                        </div>
                    )}

                    <div className="border-t pt-3">
                        <p className="text-muted-foreground text-xs">
                            Czego ten raport nie mierzy: odwołań z powodu auta
                            (powód odwołania jest polem tekstowym), kosztu
                            serwisu ani kosztu na godzinę jazdy (nie ma danych
                            kosztowych). Liczba aut w serwisie to stan na dziś,
                            nie długość przestoju: produkt nie zapisuje, od
                            kiedy auto stoi.
                        </p>
                    </div>
                </>
            )}
        </section>
    );
};
