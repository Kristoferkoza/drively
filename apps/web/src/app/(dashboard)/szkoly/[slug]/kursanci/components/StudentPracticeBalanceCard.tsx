import type { ReactNode } from 'react';

import { Clock3, Gauge, TimerReset, UserX } from 'lucide-react';

import { MetricTile, MetricTileGrid } from '@/components/metrics';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';

import { formatPracticeHours } from '@/lib/formatters/number';

import type { StudentPracticeBalance } from '../lib/schemas';

interface StudentPracticeBalanceCardProps {
    balance: StudentPracticeBalance;
    action?: ReactNode;
}

export const StudentPracticeBalanceCard = ({
    balance,
    action,
}: StudentPracticeBalanceCardProps) => (
    <Card>
        <CardHeader className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle as="h2">Saldo godzin jazdy</CardTitle>
            {action}
        </CardHeader>
        <CardContent className="space-y-4 text-sm">
            <div className="space-y-2">
                <div className="flex items-center justify-between gap-3 text-xs">
                    <span className="text-muted-foreground">
                        Realizacja praktyki z kursu
                    </span>
                    <span className="font-bold">
                        {formatPracticeHours(balance.completedUnits)} /{' '}
                        {formatPracticeHours(balance.requiredUnits)}
                    </span>
                </div>
                <Progress
                    value={balance.completionPercent}
                    aria-label={`Realizacja praktyki z kursu: ${formatPracticeHours(balance.completedUnits)} / ${formatPracticeHours(balance.requiredUnits)}`}
                />
            </div>

            <MetricTileGrid className="sm:grid-cols-2 xl:grid-cols-2">
                <MetricTile
                    variant="bordered"
                    icon={Clock3}
                    label="Zaplanowane"
                    value={formatPracticeHours(balance.scheduledUnits)}
                />
                <MetricTile
                    variant="bordered"
                    icon={Gauge}
                    label="Pozostało po planie"
                    value={formatPracticeHours(
                        balance.remainingAfterScheduledUnits,
                    )}
                />
                <MetricTile
                    variant="bordered"
                    icon={TimerReset}
                    label="Odwołane"
                    value={formatPracticeHours(balance.cancelledUnits)}
                />
                <MetricTile
                    variant="bordered"
                    icon={UserX}
                    label="Nieobecności"
                    value={formatPracticeHours(balance.noShowUnits)}
                />
                <MetricTile
                    variant="bordered"
                    icon={TimerReset}
                    label="Utracone późnym odwołaniem"
                    value={formatPracticeHours(
                        balance.lateCancellationLostUnits,
                    )}
                />
            </MetricTileGrid>

            {balance.additionalPurchasedUnits > 0 ? (
                <div className="space-y-2 rounded-none border p-3">
                    <div className="flex items-center justify-between gap-3 text-xs">
                        <span className="font-bold">Jazdy dodatkowe</span>
                        <span className="text-muted-foreground">
                            Dostępne:{' '}
                            {formatPracticeHours(
                                balance.additionalAvailableUnits,
                            )}
                        </span>
                    </div>
                    <div className="text-muted-foreground text-xs">
                        Kupione:{' '}
                        {formatPracticeHours(balance.additionalPurchasedUnits)}{' '}
                        · wykorzystane:{' '}
                        {formatPracticeHours(balance.additionalUsedUnits)} ·
                        zaplanowane:{' '}
                        {formatPracticeHours(balance.additionalScheduledUnits)}
                    </div>
                    <div className="space-y-2">
                        {balance.additionalBalances.map((item) => (
                            <div
                                key={item.uuid}
                                className="bg-muted rounded-none p-2 text-xs"
                            >
                                <div className="font-bold">
                                    {item.serviceName}
                                </div>
                                <div className="text-muted-foreground">
                                    Dostępne: {item.availableUnits}{' '}
                                    {item.unitLabel} · zaplanowane:{' '}
                                    {item.scheduledUnits} {item.unitLabel}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            ) : (
                <p className="text-muted-foreground text-xs">
                    Brak aktywnych pakietów jazd dodatkowych dla tej kategorii.
                </p>
            )}
        </CardContent>
    </Card>
);
